-- CreateTable
CREATE TABLE "screening_ranking_snapshot" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "as_of" TEXT NOT NULL,
    "algorithm_version" TEXT NOT NULL,
    "content_hash" TEXT NOT NULL,
    "parameters" TEXT NOT NULL,
    "universe_size" INTEGER NOT NULL,
    "created_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "screening_ranked_company" (
    "snapshot_id" TEXT NOT NULL,
    "final_position" INTEGER NOT NULL,
    "ticker" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sector" TEXT,
    "return_on_capital" TEXT NOT NULL,
    "earnings_yield" TEXT NOT NULL,
    "roc_position" INTEGER NOT NULL,
    "ey_position" INTEGER NOT NULL,
    "combined_rank" INTEGER NOT NULL,
    "decile" INTEGER NOT NULL,
    "market_cap" TEXT NOT NULL,
    "liquidity" TEXT NOT NULL,
    "markers" TEXT NOT NULL,
    "is_top_ranked" BOOLEAN NOT NULL,
    "memory" TEXT NOT NULL,

    PRIMARY KEY ("snapshot_id", "final_position"),
    CONSTRAINT "screening_ranked_company_snapshot_id_fkey" FOREIGN KEY ("snapshot_id") REFERENCES "screening_ranking_snapshot" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "screening_ranking_snapshot_created_at_idx" ON "screening_ranking_snapshot"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "screening_ranking_snapshot_as_of_content_hash_key" ON "screening_ranking_snapshot"("as_of", "content_hash");

-- CreateIndex
CREATE INDEX "screening_ranked_company_ticker_idx" ON "screening_ranked_company"("ticker");

-- CreateIndex
CREATE UNIQUE INDEX "screening_ranked_company_snapshot_id_ticker_key" ON "screening_ranked_company"("snapshot_id", "ticker");
