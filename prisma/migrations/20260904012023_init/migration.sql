-- CreateTable
CREATE TABLE `InstitutionSetting` (
    `id` VARCHAR(191) NOT NULL,
    `party1Name` VARCHAR(191) NOT NULL,
    `party1Nip` VARCHAR(191) NOT NULL,
    `party1RankGroup` VARCHAR(191) NOT NULL,
    `headName` VARCHAR(191) NOT NULL,
    `headNip` VARCHAR(191) NOT NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `Letter` (
    `id` VARCHAR(191) NOT NULL,
    `type` ENUM('GENERATE_PDF', 'NUMBER_ONLY') NOT NULL,
    `documentDate` DATE NOT NULL,
    `letterNumber` VARCHAR(191) NOT NULL,
    `baseSequence` INTEGER NOT NULL,
    `suffix` VARCHAR(191) NULL,
    `year` INTEGER NOT NULL,
    `category` ENUM('ALKES', 'OBAT') NULL,
    `employeeName` VARCHAR(191) NULL,
    `employeeNip` VARCHAR(191) NULL,
    `employeeRankGroup` VARCHAR(191) NULL,
    `unit` VARCHAR(191) NULL,
    `pdfFileUrl` VARCHAR(191) NULL,
    `status` ENUM('ACTIVE', 'VOID') NOT NULL DEFAULT 'ACTIVE',
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `Letter_year_idx`(`year`),
    INDEX `Letter_documentDate_idx`(`documentDate`),
    INDEX `Letter_status_idx`(`status`),
    UNIQUE INDEX `Letter_year_letterNumber_key`(`year`, `letterNumber`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateTable
CREATE TABLE `LetterItem` (
    `id` VARCHAR(191) NOT NULL,
    `letterId` VARCHAR(191) NOT NULL,
    `lineNo` INTEGER NOT NULL,
    `productName` VARCHAR(191) NOT NULL,
    `procurementYear` INTEGER NOT NULL,
    `quantity` DECIMAL(10, 2) NOT NULL,
    `unit` VARCHAR(191) NOT NULL,
    `fundingSource` VARCHAR(191) NOT NULL,
    `remarks` VARCHAR(191) NULL,

    INDEX `LetterItem_letterId_idx`(`letterId`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `LetterItem` ADD CONSTRAINT `LetterItem_letterId_fkey` FOREIGN KEY (`letterId`) REFERENCES `Letter`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
