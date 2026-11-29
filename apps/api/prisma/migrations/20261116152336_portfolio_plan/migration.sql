-- CreateTable
CREATE TABLE "portfolio_plan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "total_capital" TEXT NOT NULL,
    "target_portfolio_size" INTEGER NOT NULL,
    "tranche_interval_months" INTEGER NOT NULL,
    "start_date" TEXT NOT NULL,
    "tax_regime" TEXT NOT NULL,
    "additional_contribution_per_replacement" TEXT NOT NULL,
    "keep_if_still_top_ranked" BOOLEAN NOT NULL,
    "allow_fractional_shares" BOOLEAN NOT NULL,
    "acknowledged_at" DATETIME NOT NULL,
    "created_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "portfolio_tranche" (
    "plan_id" TEXT NOT NULL,
    "number" INTEGER NOT NULL,
    "base_date" TEXT NOT NULL,
    "size" INTEGER NOT NULL,
    "capital" TEXT NOT NULL,
    "adjusted_date" TEXT,
    "snapshot_id" TEXT,
    "ranking_as_of" TEXT,
    "recommended_at" DATETIME,

    PRIMARY KEY ("plan_id", "number")
);

-- CreateTable
CREATE TABLE "portfolio_recommendation_item" (
    "plan_id" TEXT NOT NULL,
    "tranche_number" INTEGER NOT NULL,
    "ticker" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "final_position" INTEGER NOT NULL,
    "reference_price" TEXT NOT NULL,
    "price_date" TEXT NOT NULL,
    "suggested_quantity" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "substitute_for" TEXT,
    "sort_order" INTEGER NOT NULL,

    PRIMARY KEY ("plan_id", "tranche_number", "ticker")
);

-- CreateTable
CREATE TABLE "portfolio_position" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plan_id" TEXT NOT NULL,
    "tranche_number" INTEGER NOT NULL,
    "ticker" TEXT NOT NULL,
    "cnpj" TEXT NOT NULL,
    "purchase_date" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "average_price" TEXT NOT NULL,
    "costs" TEXT NOT NULL,
    "planned_sale_date" TEXT NOT NULL,
    "is_off_list" BOOLEAN NOT NULL
);

-- CreateTable
CREATE TABLE "portfolio_deviation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "plan_id" TEXT NOT NULL,
    "tranche_number" INTEGER NOT NULL,
    "kind" TEXT NOT NULL,
    "ticker" TEXT NOT NULL,
    "occurred_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "portfolio_position_plan_id_cnpj_key" ON "portfolio_position"("plan_id", "cnpj");

-- CreateIndex
CREATE INDEX "portfolio_deviation_plan_id_idx" ON "portfolio_deviation"("plan_id");
