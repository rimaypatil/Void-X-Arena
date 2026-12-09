import { prisma, withDbRetry } from '@/lib/db/prisma';
import { MatchStatus, SlotStatus, TeamType, Prisma } from '@prisma/client';
import { SlotService } from './slotService';
import { AdminAuditService } from '@/lib/audit/adminAudit';
import { MatchCancellationService } from './matchCancellation';
import { isAssignableTournamentCategory, TournamentCategory } from './categories';
import { parseIstScheduleToDate } from '@/lib/time/ist';

export interface CreateMatchInput {
  contestId: string;
  title: string;
  category?: TournamentCategory;
  bannerImage: string;
  gameMode: string;
  teamType?: TeamType;
  matchType?: string;
  map: string;
  matchDate: Date | string;
  matchTime: string;
  registrationStart: Date | string;
  registrationEnd: Date | string;
  entryFee: number;
  prizeAmount: number;
  perKillPrize?: number | null;
  totalSlots: number;
  version?: string;
  prizeDistribution: any;
  rules?: Array<{ ruleText: string; displayOrder: number }>;
  roomId?: string | null;
  roomPassword?: string | null;
}

export interface UpdateMatchInput {
  title?: string;
  category?: TournamentCategory;
  bannerImage?: string;
  gameMode?: string;
  teamType?: TeamType;
  matchType?: string;
  map?: string;
  matchDate?: Date | string;
  matchTime?: string;
  registrationStart?: Date | string;
  registrationEnd?: Date | string;
  entryFee?: number;
  prizeAmount?: number;
  perKillPrize?: number | null;
  totalSlots?: number;
  version?: string;
  prizeDistribution?: any;
  rules?: Array<{ ruleText: string; displayOrder?: number }>;
  roomId?: string | null;
  roomPassword?: string | null;
}

export class AdminMatchService {
  /**
   * Retrieves paginated list of matches for the admin control plane with real slot & joining counts.
   */
  static async listMatches(params: {
    status?: string;
    category?: string;
    page?: number;
    limit?: number;
    search?: string;
  }) {
    const { status, category, page = 1, limit = 20, search } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.MatchWhereInput = {};
    if (status && status !== 'ALL') {
      where.status = status as MatchStatus;
    }
    if (category && category !== 'ALL' && category !== 'ALL_ARENAS') {
      where.category = category;
    }
    if (search && search.trim().length > 0) {
      where.OR = [
        { title: { contains: search.trim(), mode: 'insensitive' } },
        { contestId: { contains: search.trim(), mode: 'insensitive' } },
      ];
    }

    const [matches, total] = await withDbRetry(
      () =>
        Promise.all([
          prisma.match.findMany({
            where,
            orderBy: { matchDate: 'desc' },
            skip,
            take: limit,
            include: {
              _count: {
                select: {
                  slots: true,
                  joinings: { where: { status: 'CONFIRMED' } },
                },
              },
              result: { select: { id: true, status: true, publishedAt: true } },
            },
          }),
          prisma.match.count({ where }),
        ]),
      { operationName: 'AdminMatchService.listMatches', isIdempotent: true }
    );

    return {
      matches: matches.map((m) => ({
        id: m.id,
        contestId: m.contestId,
        title: m.title,
        category: (m.category as TournamentCategory) || 'ALL_ARENAS',
        bannerImage: m.bannerImage,
        gameMode: m.gameMode,
        teamType: m.teamType,
        map: m.map,
        status: m.status,
        matchDate: m.matchDate.toISOString(),
        matchTime: m.matchTime,
        entryFee: Number(m.entryFee),
        prizeAmount: Number(m.prizeAmount),
        perKillPrize: m.perKillPrize ? Number(m.perKillPrize) : null,
        totalSlots: m.totalSlots,
        filledSlots: m.filledSlots,
        confirmedPlayersCount: m._count.joinings,
        roomId: m.roomId,
        roomPassword: m.roomPassword,
        result: m.result,
        createdAt: m.createdAt.toISOString(),
      })),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * Retrieves complete match detail including slots, participants, rules, and result summary.
   */
  static async getMatchDetail(matchId: string) {
    const match = await withDbRetry(
      () =>
        prisma.match.findUnique({
          where: { id: matchId },
          include: {
            rules: { orderBy: { displayOrder: 'asc' } },
            slots: {
              orderBy: { slotNumber: 'asc' },
              include: {
                reservedByUser: {
                  select: { id: true, username: true, gameName: true, gameUid: true },
                },
              },
            },
            joinings: {
              orderBy: { teamNumber: 'asc' },
              include: {
                user: { select: { id: true, username: true, email: true, phone: true } },
                payments: { select: { id: true, orderId: true, amount: true, status: true, createdAt: true } },
              },
            },
            result: {
              include: {
                players: { orderBy: { rank: 'asc' } },
              },
            },
          },
        }),
      { operationName: 'AdminMatchService.getMatchDetail', isIdempotent: true }
    );

    if (!match) {
      throw new Error(`Match with ID ${matchId} not found.`);
    }

    const slotMetrics = await SlotService.getAuthoritativeSlotMetrics(matchId);

    return {
      ...match,
      category: (match.category as TournamentCategory) || 'ALL_ARENAS',
      entryFee: Number(match.entryFee),
      prizeAmount: Number(match.prizeAmount),
      perKillPrize: match.perKillPrize ? Number(match.perKillPrize) : null,
      slotMetrics,
    };
  }

  /**
   * Builds the authoritative Slot matrix rows for a match: 1 Slot = 1 Bookable Entry Seat
   * (SOLO = 1 player, DUO/SQUAD = 1 entire team booked by Team Leader).
   */
  private static buildSlotMatrix(matchId: string, _teamType: TeamType, totalSlots: number) {
    const slotsData = [];
    for (let s = 1; s <= totalSlots; s++) {
      slotsData.push({
        matchId,
        slotNumber: s,
        teamNumber: s,
        position: 1,
        status: SlotStatus.AVAILABLE,
      });
    }
    return slotsData;
  }

  /**
   * Authoritatively creates a new tournament match and auto-initializes all slot records.
   */
  static async createMatch(data: CreateMatchInput, adminUserId: string) {
    // Validate uniqueness of contestId
    const existing = await prisma.match.findUnique({
      where: { contestId: data.contestId },
    });
    if (existing) {
      throw new Error(`Contest ID "${data.contestId}" already exists. Must be unique.`);
    }

    const effectiveTeamType = data.teamType || TeamType.SOLO;
    const authoritativeMatchDate = parseIstScheduleToDate(data.matchDate, data.matchTime);

    const match = await prisma.$transaction(async (tx) => {
      const created = await tx.match.create({
        data: {
          contestId: data.contestId,
          title: data.title,
          category: data.category || 'ALL_ARENAS',
          bannerImage: data.bannerImage,
          gameMode: data.gameMode,
          teamType: effectiveTeamType,
          matchType: data.matchType || 'CLASSIC_CUSTOM',
          map: data.map,
          status: MatchStatus.DRAFT,
          matchDate: authoritativeMatchDate,
          matchTime: data.matchTime,
          registrationStart: new Date(data.registrationStart),
          registrationEnd: authoritativeMatchDate,
          entryFee: data.entryFee,
          prizeAmount: data.prizeAmount,
          perKillPrize: data.perKillPrize ?? null,
          totalSlots: data.totalSlots,
          version: data.version || 'Mobile Only',
          prizeDistribution: data.prizeDistribution || [],
          roomId: data.roomId || null,
          roomPassword: data.roomPassword || null,
          rules: data.rules && data.rules.length > 0
            ? {
                create: data.rules.map((r, idx) => ({
                  ruleText: r.ruleText,
                  displayOrder: r.displayOrder ?? idx + 1,
                  isActive: true,
                })),
              }
            : undefined,
        },
      });

      const slotsData = AdminMatchService.buildSlotMatrix(created.id, effectiveTeamType, data.totalSlots);
      if (slotsData.length > 0) {
        await tx.slot.createMany({
          data: slotsData,
        });
      }

      return created;
    });

    await AdminAuditService.record({
      action: 'MATCH_CREATED',
      actorId: adminUserId,
      entityType: 'MATCH',
      entityId: match.id,
      details: {
        contestId: match.contestId,
        title: match.title,
        totalSlots: match.totalSlots,
        prizeAmount: Number(match.prizeAmount),
      },
    });

    return match;
  }

  /**
   * Updates match details.
   */
  static async updateMatch(matchId: string, data: UpdateMatchInput, adminUserId: string) {
    const existing = await prisma.match.findUnique({ where: { id: matchId } });
    if (!existing) {
      throw new Error(`Match ${matchId} not found.`);
    }

    if (existing.status === MatchStatus.RESULTED || existing.status === MatchStatus.CANCELLED) {
      throw new Error(`Cannot update a ${existing.status} match.`);
    }

    if (data.category !== undefined && !isAssignableTournamentCategory(data.category)) {
      throw new Error('Invalid tournament category. Please select a specific game mode category.');
    }

    const nextTeamType = data.teamType ?? existing.teamType;
    const nextTotalSlots = data.totalSlots ?? existing.totalSlots;
    const teamTypeChanged = data.teamType !== undefined && data.teamType !== existing.teamType;
    const totalSlotsChanged = data.totalSlots !== undefined && data.totalSlots !== existing.totalSlots;

    if (nextTotalSlots <= 0) {
      throw new Error('Total slots must be greater than 0.');
    }

    const updated = await prisma.$transaction(async (tx) => {
      if (teamTypeChanged || totalSlotsChanged) {
        const [occupiedSlots, confirmedJoinings] = await Promise.all([
          tx.slot.count({
            where: {
              matchId,
              status: { not: SlotStatus.AVAILABLE },
            },
          }),
          tx.joining.count({
            where: {
              matchId,
              status: 'CONFIRMED',
            },
          }),
        ]);

        if (teamTypeChanged && (occupiedSlots > 0 || confirmedJoinings > 0)) {
          throw new Error('Cannot change team format after players have already joined slots.');
        }

        if (occupiedSlots === 0 && confirmedJoinings === 0) {
          await tx.slot.deleteMany({ where: { matchId } });
          const slotsData = AdminMatchService.buildSlotMatrix(matchId, nextTeamType, nextTotalSlots);
          if (slotsData.length > 0) {
            await tx.slot.createMany({ data: slotsData });
          }
        } else if (totalSlotsChanged && !teamTypeChanged) {
          if (nextTotalSlots < existing.totalSlots) {
            const occupiedAboveTarget = await tx.slot.count({
              where: {
                matchId,
                slotNumber: { gt: nextTotalSlots },
                status: { not: SlotStatus.AVAILABLE },
              },
            });
            if (occupiedAboveTarget > 0) {
              throw new Error(
                `Cannot reduce total slots to ${nextTotalSlots} because higher slot numbers are already occupied.`
              );
            }
            await tx.slot.deleteMany({
              where: {
                matchId,
                slotNumber: { gt: nextTotalSlots },
              },
            });
          } else if (nextTotalSlots > existing.totalSlots) {
            const fullMatrix = AdminMatchService.buildSlotMatrix(matchId, nextTeamType, nextTotalSlots);
            const newSlots = fullMatrix.filter((s) => s.slotNumber > existing.totalSlots);
            if (newSlots.length > 0) {
              await tx.slot.createMany({ data: newSlots });
            }
          }
        }
      }

      if (data.rules && Array.isArray(data.rules)) {
        await tx.matchRule.deleteMany({ where: { matchId } });
        if (data.rules.length > 0) {
          await tx.matchRule.createMany({
            data: data.rules.map((r, idx) => ({
              matchId,
              ruleText: r.ruleText,
              displayOrder: r.displayOrder ?? idx + 1,
              isActive: true,
            })),
          });
        }
      }

      const baseGameMode = data.gameMode ?? existing.gameMode;
      const syncedGameMode =
        teamTypeChanged && /^BATTLE_ROYALE_(SOLO|DUO|SQUAD)$/i.test(baseGameMode)
          ? `BATTLE_ROYALE_${nextTeamType}`
          : data.gameMode;

      const scheduleChanged = data.matchDate !== undefined || data.matchTime !== undefined;
      const authoritativeMatchDate = scheduleChanged
        ? parseIstScheduleToDate(data.matchDate ?? existing.matchDate, data.matchTime ?? existing.matchTime)
        : undefined;

      return tx.match.update({
        where: { id: matchId },
        data: {
          title: data.title,
          category: data.category !== undefined ? data.category : undefined,
          bannerImage: data.bannerImage,
          gameMode: syncedGameMode,
          teamType: data.teamType,
          matchType: data.matchType,
          map: data.map,
          matchDate: authoritativeMatchDate,
          matchTime: data.matchTime,
          registrationStart: data.registrationStart ? new Date(data.registrationStart) : undefined,
          registrationEnd: data.registrationEnd
            ? new Date(data.registrationEnd)
            : authoritativeMatchDate,
          entryFee: data.entryFee !== undefined ? data.entryFee : undefined,
          prizeAmount: data.prizeAmount !== undefined ? data.prizeAmount : undefined,
          perKillPrize: data.perKillPrize !== undefined ? data.perKillPrize : undefined,
          version: data.version,
          totalSlots: data.totalSlots !== undefined ? data.totalSlots : undefined,
          prizeDistribution: data.prizeDistribution !== undefined ? data.prizeDistribution : undefined,
          roomId: data.roomId !== undefined ? data.roomId : undefined,
          roomPassword: data.roomPassword !== undefined ? data.roomPassword : undefined,
        },
        include: {
          rules: { orderBy: { displayOrder: 'asc' } },
        },
      });
    });

    await AdminAuditService.record({
      action: 'MATCH_UPDATED',
      actorId: adminUserId,
      entityType: 'MATCH',
      entityId: matchId,
      details: { updatedFields: Object.keys(data) },
    });

    return updated;
  }

  /**
   * Authoritative match cancellation and atomic wallet refund wrapper.
   */
  static async cancelMatchAndRefund(matchId: string, adminUserId: string, reason: string) {
    const cancelResult = await MatchCancellationService.cancelMatchWithRefunds({
      matchId,
      adminUserId,
      reason: reason || 'Cancelled by administrator',
    });

    if (!cancelResult.alreadyCancelled) {
      await AdminAuditService.record({
        action: 'MATCH_CANCELLED',
        actorId: adminUserId,
        entityType: 'MATCH',
        entityId: matchId,
        details: { cancelResult, reason },
      });
    }

    return cancelResult;
  }

  /**
   * State machine transitions with strict idempotency and audit logs.
   */
  static async transitionStatus(params: {
    matchId: string;
    newStatus: MatchStatus;
    adminUserId: string;
    reason?: string;
    roomId?: string;
    roomPassword?: string;
  }) {
    const { matchId, newStatus, adminUserId, reason, roomId, roomPassword } = params;

    const match = await withDbRetry(
      () => prisma.match.findUnique({ where: { id: matchId } }),
      { operationName: 'AdminMatchService.transitionStatus.findUnique', isIdempotent: true }
    );
    if (!match) {
      throw new Error(`Match ${matchId} not found.`);
    }

    // IDEMPOTENCY GUARD: If already in newStatus, return safely
    if (match.status === newStatus) {
      return { match, alreadyInStatus: true };
    }

    // Handle CANCELLED transition via authoritative cancellation service (with refunds)
    if (newStatus === MatchStatus.CANCELLED) {
      const cancelResult = await AdminMatchService.cancelMatchAndRefund(
        matchId,
        adminUserId,
        reason || 'Cancelled by administrator'
      );
      const cancelledMatch = await prisma.match.findUnique({ where: { id: matchId } });
      return { match: cancelledMatch, cancelResult };
    }

    // Handle status transitions
    const updateData: Prisma.MatchUpdateInput = { status: newStatus };

    if (newStatus === MatchStatus.ONGOING) {
      if (roomId) updateData.roomId = roomId;
      if (roomPassword) updateData.roomPassword = roomPassword;
      if (roomId || roomPassword) {
        updateData.roomCredentialsPublishedAt = new Date();
      }
    }

    const updated = await withDbRetry(
      () =>
        prisma.match.update({
          where: { id: matchId },
          data: updateData,
        }),
      { operationName: 'AdminMatchService.transitionStatus.update', isIdempotent: true }
    );

    let actionEvent: any = 'MATCH_UPDATED';
    if (newStatus === MatchStatus.UPCOMING && match.status === MatchStatus.DRAFT) actionEvent = 'MATCH_PUBLISHED';
    else if (newStatus === MatchStatus.DRAFT && match.status === MatchStatus.UPCOMING) actionEvent = 'MATCH_UNPUBLISHED';
    else if (newStatus === MatchStatus.ONGOING) actionEvent = 'MATCH_STARTED';
    else if (newStatus === MatchStatus.SUSPENDED) actionEvent = 'MATCH_SUSPENDED';

    await AdminAuditService.record({
      action: actionEvent,
      actorId: adminUserId,
      entityType: 'MATCH',
      entityId: matchId,
      details: {
        from: match.status,
        to: newStatus,
        reason,
      },
    });

    return { match: updated, alreadyInStatus: false };
  }

  /**
   * Room ID & Password publisher with automated timestamping and audit trail.
   */
  static async updateRoomCredentials(params: {
    matchId: string;
    roomId: string;
    roomPassword: string;
    adminUserId: string;
  }) {
    const { matchId, roomId, roomPassword, adminUserId } = params;

    const match = await withDbRetry(
      () => prisma.match.findUnique({ where: { id: matchId } }),
      { operationName: 'AdminMatchService.transitionStatus.findUnique', isIdempotent: true }
    );
    if (!match) {
      throw new Error(`Match ${matchId} not found.`);
    }

    const updated = await prisma.match.update({
      where: { id: matchId },
      data: {
        roomId,
        roomPassword,
        roomCredentialsPublishedAt: new Date(),
      },
    });

    await AdminAuditService.record({
      action: 'ROOM_CREDENTIALS_UPDATED',
      actorId: adminUserId,
      entityType: 'MATCH',
      entityId: matchId,
      details: {
        roomId,
        publishedAt: new Date().toISOString(),
      },
    });

    return updated;
  }

  /**
   * Retrieves the current featured match for public/admin views if configured and eligible.
   */
  static async getFeaturedMatch() {
    const setting = await prisma.appSetting.findUnique({
      where: { key: 'featured_match' },
    });

    if (!setting || !setting.value) {
      return null;
    }

    const val = setting.value as { matchId?: string | null };
    if (!val.matchId) {
      return null;
    }

    const match = await prisma.match.findUnique({
      where: { id: val.matchId },
      include: {
        rules: {
          where: { isActive: true },
          orderBy: { displayOrder: 'asc' },
          select: { id: true, ruleText: true },
        },
        _count: {
          select: {
            slots: true,
            joinings: { where: { status: 'CONFIRMED' } },
          },
        },
      },
    });

    if (!match) {
      return null;
    }

    // Status Safety Guard: Only UPCOMING or ONGOING matches can be featured
    if (match.status !== MatchStatus.UPCOMING && match.status !== MatchStatus.ONGOING) {
      return null;
    }

    return {
      id: match.id,
      contestId: match.contestId,
      title: match.title,
      category: (match.category as TournamentCategory) || 'ALL_ARENAS',
      bannerImage: match.bannerImage,
      gameMode: match.gameMode,
      teamType: match.teamType,
      matchType: match.matchType,
      map: match.map,
      status: match.status,
      matchDate: match.matchDate.toISOString(),
      matchTime: match.matchTime,
      registrationStart: match.registrationStart.toISOString(),
      registrationEnd: match.registrationEnd.toISOString(),
      entryFee: Number(match.entryFee),
      prizeAmount: Number(match.prizeAmount),
      perKillPrize: match.perKillPrize ? Number(match.perKillPrize) : null,
      totalSlots: match.totalSlots,
      filledSlots: match.filledSlots,
      confirmedPlayersCount: match._count.joinings,
      version: match.version,
      prizeDistribution: match.prizeDistribution,
      rules: match.rules,
    };
  }

  /**
   * Sets or clears the current featured match.
   */
  static async setFeaturedMatch(matchId: string | null, adminUserId: string) {
    let resolvedMatch = null;

    if (matchId) {
      resolvedMatch = await prisma.match.findUnique({ where: { id: matchId } });
      if (!resolvedMatch) {
        throw new Error(`Match with ID "${matchId}" not found.`);
      }
      if (resolvedMatch.status !== MatchStatus.UPCOMING && resolvedMatch.status !== MatchStatus.ONGOING) {
        throw new Error(`Cannot feature a match in status ${resolvedMatch.status}. Must be UPCOMING or ONGOING.`);
      }
    }

    const previousSetting = await prisma.appSetting.findUnique({
      where: { key: 'featured_match' },
    });

    const previousValue = previousSetting?.value as { matchId?: string | null } | undefined;

    const updatedSetting = await prisma.appSetting.upsert({
      where: { key: 'featured_match' },
      update: {
        value: { matchId: matchId || null, updatedAt: new Date().toISOString() },
        description: 'ID of the current admin-featured promotional tournament',
      },
      create: {
        key: 'featured_match',
        value: { matchId: matchId || null, updatedAt: new Date().toISOString() },
        description: 'ID of the current admin-featured promotional tournament',
      },
    });

    await AdminAuditService.record({
      action: 'FEATURED_MATCH_UPDATE',
      actorId: adminUserId,
      entityType: 'APP_SETTING',
      entityId: 'featured_match',
      details: {
        previousMatchId: previousValue?.matchId || null,
        newMatchId: matchId || null,
        newMatchTitle: resolvedMatch?.title || null,
      },
    });

    return {
      setting: updatedSetting,
      featuredMatch: resolvedMatch ? await this.getFeaturedMatch() : null,
    };
  }
}
