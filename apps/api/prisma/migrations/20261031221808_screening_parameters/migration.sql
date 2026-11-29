-- CreateTable
CREATE TABLE "screening_parameters" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "min_daily_liquidity" TEXT NOT NULL,
    "liquidity_window_sessions" INTEGER NOT NULL,
    "min_market_cap" TEXT NOT NULL,
    "max_statement_age_days" INTEGER NOT NULL,
    "recent_results_days" INTEGER NOT NULL,
    "block_recent_results" BOOLEAN NOT NULL,
    "floor_negative_working_capital" BOOLEAN NOT NULL,
    "include_leases_in_debt" BOOLEAN NOT NULL,
    "include_minority_interest_in_ev" BOOLEAN NOT NULL,
    "max_sessions_without_trade" INTEGER NOT NULL,
    "exclude_judicial_recovery" BOOLEAN NOT NULL,
    "excluded_sectors" TEXT NOT NULL
);
