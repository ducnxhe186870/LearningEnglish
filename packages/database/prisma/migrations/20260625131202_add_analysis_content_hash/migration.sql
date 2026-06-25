/*
  Warnings:

  - Added the required column `content_hash` to the `analysis_results` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "analysis_results" ADD COLUMN     "content_hash" TEXT NOT NULL;

-- CreateIndex
CREATE INDEX "analysis_results_content_hash_idx" ON "analysis_results"("content_hash");
