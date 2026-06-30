-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'info';

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "current_streak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "daily_goal" INTEGER NOT NULL DEFAULT 20,
ADD COLUMN     "last_active_date" DATE,
ADD COLUMN     "longest_streak" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "xp" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "vocabularies" ADD COLUMN     "is_favorite" BOOLEAN NOT NULL DEFAULT false;
