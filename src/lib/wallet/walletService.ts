import { prisma } from '@/lib/db/prisma';
import { Prisma, TransactionType, TransactionStatus, NotificationType, WithdrawalStatus } from '@prisma/client';

export interface WalletBalanceSummary {
  id: string;
  userId: string;
  balance: number;
  winningBalance: number;
  depositBalance: number;
  bonusBalance: number;
  currency: string;
}

export class WalletService {
  /**
   * Core Wallet Accounting Invariant:
   * balance (spendable total) = depositBalance + winningBalance + bonusBalance.
   */
  static validateInvariant(wallet: {
    balance: Prisma.Decimal | number;
    winningBalance: Prisma.Decimal | number;
    depositBalance: Prisma.Decimal | number;
    bonusBalance: Prisma.Decimal | number;
  }): boolean {
    const total = Number(wallet.balance);
    const sum =
      Number(wallet.depositBalance) +
      Number(wallet.winningBalance) +
      Number(wallet.bonusBalance);
    // Float comparison tolerance
    return Math.abs(total - sum) < 0.01;
  }

  /**
   * Retrieves authoritative wallet for a user, provisioning one if not yet present.
   */
  static async getWallet(userId: string, tx: Prisma.TransactionClient = prisma): Promise<WalletBalanceSummary> {
    let wallet = await tx.wallet.findUnique({
      where: { userId },
    });

    if (!wallet) {
      wallet = await tx.wallet.create({
        data: {
          userId,
          balance: 0,
          winningBalance: 0,
          depositBalance: 0,
          bonusBalance: 0,
          currency: 'INR',
        },
      });
    }

    return {
      id: wallet.id,
      userId: wallet.userId,
      balance: Number(wallet.balance),
      winningBalance: Number(wallet.winningBalance),
      depositBalance: Number(wallet.depositBalance),
      bonusBalance: Number(wallet.bonusBalance),
      currency: wallet.currency,
    };
  }

  /**
   * Concurrency-safe, atomic prize credit inside an active database transaction.
   * Locks wallet, ensures idempotency, maintains invariant, and appends immutable ledger entry.
   */
  static async creditPrize(params: {
    tx: Prisma.TransactionClient;
    userId: string;
    amount: number;
    referenceType: string;
    referenceId: string;
    idempotencyKey: string;
    description: string;
  }) {
    const { tx, userId, amount, referenceType, referenceId, idempotencyKey, description } = params;

    if (amount <= 0) {
      return null;
    }

    // Check if this exact prize transaction was already settled
    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    // Ensure wallet exists
    await this.getWallet(userId, tx);

    // Row-level lock / re-read wallet inside the transaction
    const [lockedWallet] = await tx.$queryRaw<Array<{
      id: string;
      balance: Prisma.Decimal;
      winning_balance: Prisma.Decimal;
      deposit_balance: Prisma.Decimal;
      bonus_balance: Prisma.Decimal;
    }>>`SELECT id, balance, "winningBalance" as winning_balance, "depositBalance" as deposit_balance, "bonusBalance" as bonus_balance FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;

    const balanceBefore = Number(lockedWallet.balance);
    const balanceAfter = Number((balanceBefore + amount).toFixed(2));
    const newWinningBalance = Number((Number(lockedWallet.winning_balance) + amount).toFixed(2));

    // Update wallet
    await tx.wallet.update({
      where: { id: lockedWallet.id },
      data: {
        balance: balanceAfter,
        winningBalance: newWinningBalance,
      },
    });

    // Create immutable ledger entry
    const transaction = await tx.walletTransaction.create({
      data: {
        walletId: lockedWallet.id,
        userId,
        type: TransactionType.PRIZE_WIN,
        amount,
        balanceBefore,
        balanceAfter,
        referenceType,
        referenceId,
        status: TransactionStatus.COMPLETED,
        idempotencyKey,
        description,
      },
    });

    return transaction;
  }

  /**
   * Concurrency-safe, atomic UPI deposit credit inside an active database transaction.
   * Locks wallet, ensures idempotency, maintains depositBalance + balance invariant, and appends ledger entry.
   */
  static async creditDeposit(params: {
    tx: Prisma.TransactionClient;
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId: string;
    idempotencyKey: string;
    description: string;
  }) {
    const {
      tx,
      userId,
      amount,
      referenceType = 'WALLET_TOPUP',
      referenceId,
      idempotencyKey,
      description,
    } = params;

    if (amount <= 0) {
      return null;
    }

    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    await this.getWallet(userId, tx);

    const [lockedWallet] = await tx.$queryRaw<
      Array<{
        id: string;
        balance: Prisma.Decimal;
        deposit_balance: Prisma.Decimal;
      }>
    >`SELECT id, balance, "depositBalance" as deposit_balance FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;

    const balanceBefore = Number(lockedWallet.balance);
    const balanceAfter = Number((balanceBefore + amount).toFixed(2));
    const newDepositBalance = Number((Number(lockedWallet.deposit_balance) + amount).toFixed(2));

    await tx.wallet.update({
      where: { id: lockedWallet.id },
      data: {
        balance: balanceAfter,
        depositBalance: newDepositBalance,
      },
    });

    return tx.walletTransaction.create({
      data: {
        walletId: lockedWallet.id,
        userId,
        type: TransactionType.DEPOSIT,
        amount,
        balanceBefore,
        balanceAfter,
        referenceType,
        referenceId,
        status: TransactionStatus.COMPLETED,
        idempotencyKey,
        description,
      },
    });
  }

  /**
   * Concurrency-safe, atomic tournament entry debit inside an active database transaction.
   * Locks wallet, verifies sufficient balance, deducts deposit -> bonus -> winning balances,
   * and records an immutable TOURNAMENT_ENTRY ledger entry.
   */
  static async debitTournamentEntry(params: {
    tx: Prisma.TransactionClient;
    userId: string;
    amount: number;
    referenceId: string;
    idempotencyKey: string;
    description: string;
  }): Promise<
    | { ok: true; balanceAfter: number; transaction: any }
    | { ok: false; currentBalance: number; shortfall: number }
  > {
    const { tx, userId, amount, referenceId, idempotencyKey, description } = params;

    if (amount <= 0) {
      const wallet = await this.getWallet(userId, tx);
      return { ok: true, balanceAfter: wallet.balance, transaction: null };
    }

    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return { ok: true, balanceAfter: Number(existing.balanceAfter), transaction: existing };
    }

    await this.getWallet(userId, tx);

    const [lockedWallet] = await tx.$queryRaw<
      Array<{
        id: string;
        balance: Prisma.Decimal;
        winning_balance: Prisma.Decimal;
        deposit_balance: Prisma.Decimal;
        bonus_balance: Prisma.Decimal;
      }>
    >`SELECT id, balance, "winningBalance" as winning_balance, "depositBalance" as deposit_balance, "bonusBalance" as bonus_balance FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;

    const balanceBefore = Number(lockedWallet.balance);
    if (balanceBefore + 0.0001 < amount) {
      return {
        ok: false,
        currentBalance: Number(balanceBefore.toFixed(2)),
        shortfall: Number((amount - balanceBefore).toFixed(2)),
      };
    }

    let remaining = amount;
    let depositBal = Number(lockedWallet.deposit_balance);
    let bonusBal = Number(lockedWallet.bonus_balance);
    let winningBal = Number(lockedWallet.winning_balance);

    const fromDeposit = Math.min(depositBal, remaining);
    depositBal = Number((depositBal - fromDeposit).toFixed(2));
    remaining = Number((remaining - fromDeposit).toFixed(2));

    if (remaining > 0) {
      const fromBonus = Math.min(bonusBal, remaining);
      bonusBal = Number((bonusBal - fromBonus).toFixed(2));
      remaining = Number((remaining - fromBonus).toFixed(2));
    }

    if (remaining > 0) {
      const fromWinning = Math.min(winningBal, remaining);
      winningBal = Number((winningBal - fromWinning).toFixed(2));
      remaining = Number((remaining - fromWinning).toFixed(2));
    }

    const balanceAfter = Number((depositBal + bonusBal + winningBal).toFixed(2));

    await tx.wallet.update({
      where: { id: lockedWallet.id },
      data: {
        balance: balanceAfter,
        depositBalance: depositBal,
        bonusBalance: bonusBal,
        winningBalance: winningBal,
      },
    });

    const transaction = await tx.walletTransaction.create({
      data: {
        walletId: lockedWallet.id,
        userId,
        type: TransactionType.TOURNAMENT_ENTRY,
        amount: -amount,
        balanceBefore,
        balanceAfter,
        referenceType: 'MATCH_JOINING',
        referenceId,
        status: TransactionStatus.COMPLETED,
        idempotencyKey,
        description,
      },
    });

    return { ok: true, balanceAfter, transaction };
  }

  /**
   * Concurrency-safe, idempotent refund credit inside an active database transaction.
   * Locks wallet, prevents duplicate refunds via idempotencyKey, credits depositBalance + balance,
   * and records an immutable REFUND ledger entry.
   */
  static async creditRefund(params: {
    tx: Prisma.TransactionClient;
    userId: string;
    amount: number;
    referenceType?: string;
    referenceId: string;
    idempotencyKey: string;
    description: string;
  }) {
    const {
      tx,
      userId,
      amount,
      referenceType = 'MATCH_CANCELLATION',
      referenceId,
      idempotencyKey,
      description,
    } = params;

    if (amount <= 0) {
      return null;
    }

    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    await this.getWallet(userId, tx);

    const [lockedWallet] = await tx.$queryRaw<
      Array<{
        id: string;
        balance: Prisma.Decimal;
        deposit_balance: Prisma.Decimal;
      }>
    >`SELECT id, balance, "depositBalance" as deposit_balance FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;

    const balanceBefore = Number(lockedWallet.balance);
    const balanceAfter = Number((balanceBefore + amount).toFixed(2));
    const newDepositBalance = Number((Number(lockedWallet.deposit_balance) + amount).toFixed(2));

    await tx.wallet.update({
      where: { id: lockedWallet.id },
      data: {
        balance: balanceAfter,
        depositBalance: newDepositBalance,
      },
    });

    return tx.walletTransaction.create({
      data: {
        walletId: lockedWallet.id,
        userId,
        type: TransactionType.REFUND,
        amount,
        balanceBefore,
        balanceAfter,
        referenceType,
        referenceId,
        status: TransactionStatus.COMPLETED,
        idempotencyKey,
        description,
      },
    });
  }

  /**
   * Compensating adjustment for administrative corrections.
   * Produces a new auditable ADJUSTMENT transaction without mutating past ledger records.
   */
  static async applyAdjustment(params: {
    tx: Prisma.TransactionClient;
    userId: string;
    amountDelta: number; // Positive = credit, negative = debit
    referenceType: string;
    referenceId: string;
    idempotencyKey: string;
    description: string;
  }) {
    const { tx, userId, amountDelta, referenceType, referenceId, idempotencyKey, description } = params;

    if (amountDelta === 0) {
      return null;
    }

    const existing = await tx.walletTransaction.findUnique({
      where: { idempotencyKey },
    });
    if (existing) {
      return existing;
    }

    await this.getWallet(userId, tx);

    const [lockedWallet] = await tx.$queryRaw<Array<{
      id: string;
      balance: Prisma.Decimal;
      winning_balance: Prisma.Decimal;
      deposit_balance: Prisma.Decimal;
      bonus_balance: Prisma.Decimal;
    }>>`SELECT id, balance, "winningBalance" as winning_balance, "depositBalance" as deposit_balance, "bonusBalance" as bonus_balance FROM "Wallet" WHERE "userId" = ${userId} FOR UPDATE`;

    const balanceBefore = Number(lockedWallet.balance);
    const balanceAfter = Math.max(0, Number((balanceBefore + amountDelta).toFixed(2)));
    const winningBefore = Number(lockedWallet.winning_balance);
    const newWinningBalance = Math.max(0, Number((winningBefore + amountDelta).toFixed(2)));

    await tx.wallet.update({
      where: { id: lockedWallet.id },
      data: {
        balance: balanceAfter,
        winningBalance: newWinningBalance,
      },
    });

    const transaction = await tx.walletTransaction.create({
      data: {
        walletId: lockedWallet.id,
        userId,
        type: TransactionType.ADJUSTMENT,
        amount: Math.abs(amountDelta),
        balanceBefore,
        balanceAfter,
        referenceType,
        referenceId,
        status: TransactionStatus.COMPLETED,
        idempotencyKey,
        description: `${description} (${amountDelta > 0 ? '+' : ''}₹${amountDelta.toFixed(2)})`,
      },
    });

    return transaction;
  }

  /**
   * Paginated ledger transactions with filtering
   */
  static async getTransactions(params: {
    userId: string;
    filter?: 'ALL' | 'ENTRIES' | 'WINNINGS' | 'REFUNDS' | 'ADJUSTMENTS';
    page?: number;
    limit?: number;
  }) {
    const { userId, filter = 'ALL', page = 1, limit = 20 } = params;
    const skip = (page - 1) * limit;

    const where: Prisma.WalletTransactionWhereInput = { userId };

    if (filter === 'ENTRIES') {
      where.type = TransactionType.TOURNAMENT_ENTRY;
    } else if (filter === 'WINNINGS') {
      where.type = TransactionType.PRIZE_WIN;
    } else if (filter === 'REFUNDS') {
      where.type = TransactionType.REFUND;
    } else if (filter === 'ADJUSTMENTS') {
      where.type = TransactionType.ADJUSTMENT;
    }

    const [transactions, total] = await Promise.all([
      prisma.walletTransaction.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip,
        take: limit,
      }),
      prisma.walletTransaction.count({ where }),
    ]);

    return {
      transactions: transactions.map((t) => ({
        id: t.id,
        type: t.type,
        amount: Number(t.amount),
        balanceBefore: Number(t.balanceBefore),
        balanceAfter: Number(t.balanceAfter),
        referenceType: t.referenceType,
        referenceId: t.referenceId,
        status: t.status,
        description: t.description,
        createdAt: t.createdAt.toISOString(),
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
   * Submits an atomic UPI withdrawal request, reserving/deducting Winning Cash immediately.
   */
  static async requestWithdrawal(params: {
    userId: string;
    accountHolderName: string;
    upiId: string;
    amount: number;
  }) {
    const cleanName = params.accountHolderName.trim();
    const cleanUpi = params.upiId.trim();
    const amount = Number(Number(params.amount).toFixed(2));

    if (!cleanName) {
      throw new Error('Account holder name is required.');
    }
    if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9.-]+$/.test(cleanUpi)) {
      throw new Error('Please enter a valid UPI ID (e.g., player@upi).');
    }
    if (!Number.isFinite(amount) || amount < 10) {
      throw new Error('Minimum withdrawal amount is ₹10.');
    }

    return prisma.$transaction(async (tx) => {
      await this.getWallet(params.userId, tx);

      const [lockedWallet] = await tx.$queryRaw<
        Array<{
          id: string;
          balance: Prisma.Decimal;
          winning_balance: Prisma.Decimal;
          deposit_balance: Prisma.Decimal;
          bonus_balance: Prisma.Decimal;
        }>
      >`SELECT id, balance, "winningBalance" as winning_balance, "depositBalance" as deposit_balance, "bonusBalance" as bonus_balance FROM "Wallet" WHERE "userId" = ${params.userId} FOR UPDATE`;

      const winningBefore = Number(lockedWallet.winning_balance);
      const balanceBefore = Number(lockedWallet.balance);

      if (winningBefore + 0.0001 < amount || balanceBefore + 0.0001 < amount) {
        throw new Error('Insufficient withdrawable balance. Only Winning Cash can be withdrawn.');
      }

      const newWinningBalance = Number((winningBefore - amount).toFixed(2));
      const balanceAfter = Number(
        (
          Number(lockedWallet.deposit_balance) +
          newWinningBalance +
          Number(lockedWallet.bonus_balance)
        ).toFixed(2)
      );

      await tx.wallet.update({
        where: { id: lockedWallet.id },
        data: {
          balance: balanceAfter,
          winningBalance: newWinningBalance,
        },
      });

      const txn = await tx.walletTransaction.create({
        data: {
          walletId: lockedWallet.id,
          userId: params.userId,
          type: TransactionType.WITHDRAWAL,
          amount: -amount,
          balanceBefore,
          balanceAfter,
          referenceType: 'WITHDRAWAL_REQUEST',
          status: TransactionStatus.PENDING,
          description: `UPI Withdrawal Request (${cleanUpi})`,
        },
      });

      const withdrawal = await tx.withdrawalRequest.create({
        data: {
          userId: params.userId,
          accountHolderName: cleanName,
          upiId: cleanUpi,
          amount,
          status: WithdrawalStatus.PENDING,
          walletTransactionId: txn.id,
        },
      });

      await tx.walletTransaction.update({
        where: { id: txn.id },
        data: { referenceId: withdrawal.id },
      });

      await tx.notification.create({
        data: {
          userId: params.userId,
          type: NotificationType.PAYMENT,
          title: 'Withdrawal Request Submitted',
          message: `Your withdrawal of ₹${amount.toFixed(2)} to ${cleanUpi} is under review.`,
          actionUrl: '/arena/wallet',
          isRead: false,
          metadata: {
            withdrawalId: withdrawal.id,
            amount,
            upiId: cleanUpi,
          },
        },
      });

      return {
        withdrawal: {
          ...withdrawal,
          amount: Number(withdrawal.amount),
        },
        wallet: {
          balance: balanceAfter,
          winningBalance: newWinningBalance,
          depositBalance: Number(lockedWallet.deposit_balance),
          bonusBalance: Number(lockedWallet.bonus_balance),
        },
      };
    });
  }

  /**
   * Processes an admin APPROVE or REJECT decision on a PENDING withdrawal request atomically.
   */
  static async processWithdrawalDecision(params: {
    requestId: string;
    adminId: string;
    action: 'APPROVE' | 'REJECT';
    feedback?: string;
  }) {
    const cleanFeedback = (params.feedback || '').trim();
    if (params.action === 'REJECT' && !cleanFeedback) {
      throw new Error('Rejection feedback is required so the player knows why it was refunded.');
    }

    return prisma.$transaction(async (tx) => {
      const [lockedReq] = await tx.$queryRaw<
        Array<{
          id: string;
          userId: string;
          upiId: string;
          amount: Prisma.Decimal;
          status: string;
          walletTransactionId: string | null;
        }>
      >`SELECT id, "userId", "upiId", amount, status, "walletTransactionId" FROM "WithdrawalRequest" WHERE id = ${params.requestId} FOR UPDATE`;

      if (!lockedReq) {
        throw new Error('Withdrawal request not found.');
      }

      if (lockedReq.status !== WithdrawalStatus.PENDING) {
        throw new Error('Request already processed.');
      }

      const amt = Number(lockedReq.amount);

      if (params.action === 'APPROVE') {
        const finalNote = cleanFeedback || 'Paid via UPI';
        const updatedReq = await tx.withdrawalRequest.update({
          where: { id: lockedReq.id },
          data: {
            status: WithdrawalStatus.APPROVED,
            adminFeedback: finalNote,
            processedById: params.adminId,
            processedAt: new Date(),
          },
        });

        if (lockedReq.walletTransactionId) {
          await tx.walletTransaction.update({
            where: { id: lockedReq.walletTransactionId },
            data: {
              status: TransactionStatus.COMPLETED,
              description: cleanFeedback
                ? `UPI Withdrawal Paid (${lockedReq.upiId}) — ${cleanFeedback}`
                : `UPI Withdrawal Paid (${lockedReq.upiId})`,
            },
          });
        }

        await tx.notification.create({
          data: {
            userId: lockedReq.userId,
            type: NotificationType.PAYMENT,
            title: `Withdrawal Paid — ₹${amt.toFixed(2)}`,
            message: `₹${amt.toFixed(2)} has been sent to ${lockedReq.upiId}.${
              cleanFeedback ? ` Note: ${cleanFeedback}` : ''
            }`,
            actionUrl: '/arena/wallet',
            isRead: false,
            metadata: {
              withdrawalId: lockedReq.id,
              amount: amt,
              upiId: lockedReq.upiId,
            },
          },
        });

        return {
          withdrawal: {
            ...updatedReq,
            amount: Number(updatedReq.amount),
          },
        };
      }

      // REJECT & REFUND
      await this.getWallet(lockedReq.userId, tx);

      const [lockedWallet] = await tx.$queryRaw<
        Array<{
          id: string;
          balance: Prisma.Decimal;
          winning_balance: Prisma.Decimal;
          deposit_balance: Prisma.Decimal;
          bonus_balance: Prisma.Decimal;
        }>
      >`SELECT id, balance, "winningBalance" as winning_balance, "depositBalance" as deposit_balance, "bonusBalance" as bonus_balance FROM "Wallet" WHERE "userId" = ${lockedReq.userId} FOR UPDATE`;

      const balanceBefore = Number(lockedWallet.balance);
      const newWinningBalance = Number((Number(lockedWallet.winning_balance) + amt).toFixed(2));
      const balanceAfter = Number(
        (
          Number(lockedWallet.deposit_balance) +
          newWinningBalance +
          Number(lockedWallet.bonus_balance)
        ).toFixed(2)
      );

      await tx.wallet.update({
        where: { id: lockedWallet.id },
        data: {
          balance: balanceAfter,
          winningBalance: newWinningBalance,
        },
      });

      if (lockedReq.walletTransactionId) {
        await tx.walletTransaction.update({
          where: { id: lockedReq.walletTransactionId },
          data: {
            status: TransactionStatus.FAILED,
          },
        });
      }

      await tx.walletTransaction.create({
        data: {
          walletId: lockedWallet.id,
          userId: lockedReq.userId,
          type: TransactionType.REFUND,
          amount: amt,
          balanceBefore,
          balanceAfter,
          referenceType: 'WITHDRAWAL_REJECTION',
          referenceId: lockedReq.id,
          status: TransactionStatus.COMPLETED,
          idempotencyKey: `WITHDRAWAL_REFUND_${lockedReq.id}`,
          description: `Withdrawal Refunded: ${cleanFeedback}`,
        },
      });

      const updatedReq = await tx.withdrawalRequest.update({
        where: { id: lockedReq.id },
        data: {
          status: WithdrawalStatus.REJECTED,
          adminFeedback: cleanFeedback,
          processedById: params.adminId,
          processedAt: new Date(),
        },
      });

      await tx.notification.create({
        data: {
          userId: lockedReq.userId,
          type: NotificationType.PAYMENT,
          title: `Withdrawal Rejected — ₹${amt.toFixed(2)} Refunded`,
          message: `Reason: ${cleanFeedback}. ₹${amt.toFixed(2)} has been credited back to your wallet.`,
          actionUrl: '/arena/wallet',
          isRead: false,
          metadata: {
            withdrawalId: lockedReq.id,
            amount: amt,
            feedback: cleanFeedback,
          },
        },
      });

      return {
        withdrawal: {
          ...updatedReq,
          amount: Number(updatedReq.amount),
        },
      };
    });
  }
}
