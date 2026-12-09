import { PrismaClient } from '@prisma/client';

declare global {
  // eslint-disable-next-line no-var
  var prisma: PrismaClient | undefined;
}

/**
 * Singleton PrismaClient instance attached to globalThis in development
 * to prevent duplicate clients during Next.js App Router hot module reloads.
 */
export const prisma: PrismaClient =
  global.prisma ||
  new PrismaClient({
    log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
  });

if (process.env.NODE_ENV !== 'production') {
  global.prisma = prisma;
}

let schemaEnsured = false;
export async function ensureCategorySchema(): Promise<void> {
  if (schemaEnsured) return;
  schemaEnsured = true;
  try {
    await prisma.$executeRawUnsafe(
      `ALTER TABLE "Match" ADD COLUMN IF NOT EXISTS "category" TEXT NOT NULL DEFAULT 'ALL_ARENAS';`
    );
    await prisma.$executeRawUnsafe(
      `CREATE INDEX IF NOT EXISTS "Match_category_status_idx" ON "Match"("category", "status");`
    );

    // Safely decouple Match from legacy Game table (remove foreign key, drop index, remove gameId column, drop Game table)
    await prisma.$executeRawUnsafe(`ALTER TABLE "Match" DROP CONSTRAINT IF EXISTS "Match_gameId_fkey";`).catch(() => {});
    await prisma.$executeRawUnsafe(`DROP INDEX IF EXISTS "Match_gameId_status_idx";`).catch(() => {});
    await prisma.$executeRawUnsafe(`ALTER TABLE "Match" DROP COLUMN IF EXISTS "gameId";`).catch(() => {});
    await prisma.$executeRawUnsafe(`DROP TABLE IF EXISTS "Game";`).catch(() => {});
    await prisma.$executeRawUnsafe(`DROP TYPE IF EXISTS "GameStatus";`).catch(() => {});
  } catch {
    // Non-fatal if table not created yet or already exists
  }
}

// Automatically ensure category schema in background
ensureCategorySchema().catch(() => {});

/**
 * Checks whether an error is a transient PostgreSQL / Supabase pooler connection failure.
 * Typical on remote connections when Supavisor / PgBouncer drops idle TCP sockets.
 */
export function isPrismaConnectionError(error: any): boolean {
  if (!error) return false;

  // Standard Prisma error codes for connection drops / pooler timeouts
  // P1001: Can't reach database server
  // P1002: The database server was reached but timed out
  // P1017: Server has closed the connection
  // P2024: Timed out fetching a new connection from the connection pool
  if (['P1001', 'P1002', 'P1017', 'P2024'].includes(error.code)) {
    return true;
  }

  const msg = String(error.message || '');
  return (
    msg.includes('forcibly closed by the remote host') ||
    msg.includes('ECONNRESET') ||
    msg.includes('Connection terminated') ||
    msg.includes('closed the connection') ||
    msg.includes('Connection reset by peer') ||
    msg.includes('socket hang up') ||
    msg.includes('connection timed out')
  );
}

/**
 * Bounded database retry helper for safe, idempotent queries.
 * Automatically recovers from remote host connection drops without retrying non-idempotent writes blindly.
 */
export async function withDbRetry<T>(
  operation: () => Promise<T>,
  options: { maxRetries?: number; operationName?: string; isIdempotent?: boolean } = {}
): Promise<T> {
  const { maxRetries = 2, operationName = 'Database operation', isIdempotent = true } = options;
  let attempts = 0;

  while (attempts < maxRetries) {
    try {
      return await operation();
    } catch (error: any) {
      attempts++;
      // Only retry if confirmed transient connection failure AND operation is idempotent
      if (isIdempotent && isPrismaConnectionError(error) && attempts < maxRetries) {
        console.warn(
          `[Prisma Recovery] Transient connection reset during "${operationName}". Reconnecting socket (attempt ${attempts + 1}/${maxRetries})...`
        );
        try {
          await prisma.$disconnect().catch(() => {});
        } catch {}
        await new Promise((resolve) => setTimeout(resolve, 300));
        continue;
      }
      throw error;
    }
  }
  throw new Error(`[Prisma] ${operationName} failed after ${maxRetries} attempts.`);
}
