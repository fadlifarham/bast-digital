-- CreateEnum
CREATE TYPE "LetterType" AS ENUM ('GENERATE_PDF', 'NUMBER_ONLY');

-- CreateEnum
CREATE TYPE "Category" AS ENUM ('ALKES', 'OBAT');

-- CreateEnum
CREATE TYPE "LetterStatus" AS ENUM ('ACTIVE', 'VOID');

-- CreateTable
CREATE TABLE "InstitutionSetting" (
    "id" TEXT NOT NULL,
    "party1Name" TEXT NOT NULL,
    "party1Nip" TEXT NOT NULL,
    "party1RankGroup" TEXT NOT NULL,
    "headName" TEXT NOT NULL,
    "headNip" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "InstitutionSetting_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Letter" (
    "id" TEXT NOT NULL,
    "type" "LetterType" NOT NULL,
    "documentDate" DATE NOT NULL,
    "letterNumber" TEXT NOT NULL,
    "baseSequence" INTEGER NOT NULL,
    "suffix" TEXT,
    "year" INTEGER NOT NULL,
    "purpose" TEXT,
    "category" "Category",
    "employeeName" TEXT,
    "employeeNip" TEXT,
    "employeeRankGroup" TEXT,
    "unit" TEXT,
    "pdfFileUrl" TEXT,
    "status" "LetterStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Letter_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LetterItem" (
    "id" TEXT NOT NULL,
    "letterId" TEXT NOT NULL,
    "lineNo" INTEGER NOT NULL,
    "productName" TEXT NOT NULL,
    "procurementYear" INTEGER NOT NULL,
    "quantity" DECIMAL(10,2) NOT NULL,
    "unit" TEXT NOT NULL,
    "fundingSource" TEXT NOT NULL,
    "remarks" TEXT,

    CONSTRAINT "LetterItem_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "Letter_year_idx" ON "Letter"("year");

-- CreateIndex
CREATE INDEX "Letter_documentDate_idx" ON "Letter"("documentDate");

-- CreateIndex
CREATE INDEX "Letter_status_idx" ON "Letter"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Letter_year_letterNumber_key" ON "Letter"("year", "letterNumber");

-- CreateIndex
CREATE INDEX "LetterItem_letterId_idx" ON "LetterItem"("letterId");

-- AddForeignKey
ALTER TABLE "LetterItem" ADD CONSTRAINT "LetterItem_letterId_fkey" FOREIGN KEY ("letterId") REFERENCES "Letter"("id") ON DELETE CASCADE ON UPDATE CASCADE;

