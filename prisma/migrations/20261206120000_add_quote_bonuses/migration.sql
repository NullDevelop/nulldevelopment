-- CreateTable
CREATE TABLE "quote_bonuses" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "freeMonths" INTEGER NOT NULL DEFAULT 12,
    "renewalFee" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "renewalCycle" TEXT NOT NULL DEFAULT 'anual',
    "order" INTEGER NOT NULL DEFAULT 0,
    "quoteId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "quote_bonuses_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "quote_bonuses_quoteId_idx" ON "quote_bonuses"("quoteId");

-- AddForeignKey
ALTER TABLE "quote_bonuses" ADD CONSTRAINT "quote_bonuses_quoteId_fkey" FOREIGN KEY ("quoteId") REFERENCES "quotes"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AlterTable
ALTER TABLE "quotes" ADD COLUMN "clientPhone" TEXT;
