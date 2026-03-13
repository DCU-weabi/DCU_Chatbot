/*
  Warnings:

  - You are about to drop the column `role` on the `ChatSession` table. All the data in the column will be lost.
  - You are about to drop the column `sessionKey` on the `ChatSession` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[guestSessionId]` on the table `ChatSession` will be added. If there are existing duplicate values, this will fail.

*/
-- DropIndex
DROP INDEX "ChatSession_sessionKey_key";

-- DropIndex
DROP INDEX "Faq_categoryId_idx";

-- AlterTable
ALTER TABLE "ChatSession" DROP COLUMN "role",
DROP COLUMN "sessionKey",
ADD COLUMN     "guestSessionId" TEXT,
ADD COLUMN     "title" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "ChatSession_guestSessionId_key" ON "ChatSession"("guestSessionId");

-- CreateIndex
CREATE INDEX "ChatSession_updatedAt_idx" ON "ChatSession"("updatedAt");

-- CreateIndex
CREATE INDEX "Faq_categoryId_order_idx" ON "Faq"("categoryId", "order");

-- CreateIndex
CREATE INDEX "Faq_isActive_idx" ON "Faq"("isActive");

-- CreateIndex
CREATE INDEX "FaqCategory_order_idx" ON "FaqCategory"("order");

-- CreateIndex
CREATE INDEX "RefreshToken_expiresAt_idx" ON "RefreshToken"("expiresAt");

-- CreateIndex
CREATE INDEX "User_createdAt_idx" ON "User"("createdAt");
