-- AlterTable
ALTER TABLE "market_data_company" ADD COLUMN "market" TEXT;

-- AD-009: até aqui o importador só guardava as linhas de bolsa.
UPDATE "market_data_company" SET "market" = 'BOLSA';
