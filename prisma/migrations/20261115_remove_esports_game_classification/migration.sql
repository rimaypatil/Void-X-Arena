-- Safe migration: Remove Esports Game classification
-- Drops foreign key from Match to Game, drops index on Match(gameId, status), drops gameId column, and removes Game table and GameStatus enum.

-- 1. Drop foreign key constraint on Match if it exists
ALTER TABLE "Match" DROP CONSTRAINT IF EXISTS "Match_gameId_fkey";

-- 2. Drop index on Match(gameId, status)
DROP INDEX IF EXISTS "Match_gameId_status_idx";

-- 3. Drop indexes on Game
DROP INDEX IF EXISTS "Game_status_displayOrder_idx";
DROP INDEX IF EXISTS "Game_slug_key";

-- 4. Drop column gameId from Match table (preserving all existing tournament data, categories, slots, rules, joinings, and results)
ALTER TABLE "Match" DROP COLUMN IF EXISTS "gameId";

-- 5. Drop Game table
DROP TABLE IF EXISTS "Game";

-- 6. Drop GameStatus enum
DROP TYPE IF EXISTS "GameStatus";

