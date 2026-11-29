-- CreateTable
CREATE TABLE "market_data_company" (
    "cnpj" TEXT NOT NULL PRIMARY KEY,
    "cvm_code" TEXT NOT NULL,
    "legal_name" TEXT NOT NULL,
    "trade_name" TEXT,
    "sector" TEXT,
    "status" TEXT NOT NULL,
    "issuer_status" TEXT
);

-- CreateTable
CREATE TABLE "market_data_ticker_listing" (
    "ticker" TEXT NOT NULL PRIMARY KEY,
    "cnpj" TEXT NOT NULL,
    "share_class" TEXT NOT NULL,
    "market" TEXT,
    "listing_segment" TEXT,
    "is_active" BOOLEAN NOT NULL
);

-- CreateTable
CREATE TABLE "market_data_financial_statement" (
    "cnpj" TEXT NOT NULL,
    "reference_date" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "received_at" TEXT NOT NULL,
    "link" TEXT NOT NULL,
    "is_current" BOOLEAN NOT NULL,
    "cvm_code" TEXT NOT NULL,

    PRIMARY KEY ("cnpj", "reference_date", "version", "type")
);

-- CreateTable
CREATE TABLE "market_data_statement_line" (
    "cnpj" TEXT NOT NULL,
    "reference_date" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "scope" TEXT NOT NULL,
    "account_code" TEXT NOT NULL,
    "period_order" TEXT NOT NULL,
    "period_start" TEXT NOT NULL,
    "period_end" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    PRIMARY KEY ("cnpj", "reference_date", "version", "type", "scope", "account_code", "period_order", "period_start", "period_end"),
    CONSTRAINT "market_data_statement_line_cnpj_reference_date_version_type_fkey" FOREIGN KEY ("cnpj", "reference_date", "version", "type") REFERENCES "market_data_financial_statement" ("cnpj", "reference_date", "version", "type") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "market_data_share_count" (
    "cnpj" TEXT NOT NULL,
    "reference_date" TEXT NOT NULL,
    "version" INTEGER NOT NULL,
    "type" TEXT NOT NULL,
    "common_paid_in" TEXT NOT NULL,
    "preferred_paid_in" TEXT NOT NULL,
    "common_treasury" TEXT NOT NULL,
    "preferred_treasury" TEXT NOT NULL,

    PRIMARY KEY ("cnpj", "reference_date", "version", "type"),
    CONSTRAINT "market_data_share_count_cnpj_reference_date_version_type_fkey" FOREIGN KEY ("cnpj", "reference_date", "version", "type") REFERENCES "market_data_financial_statement" ("cnpj", "reference_date", "version", "type") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "market_data_daily_quote" (
    "ticker" TEXT NOT NULL,
    "session_date" TEXT NOT NULL,
    "close" TEXT NOT NULL,
    "volume" TEXT NOT NULL,
    "trade_count" INTEGER NOT NULL,
    "quantity" TEXT NOT NULL,
    "specification" TEXT NOT NULL,
    "isin" TEXT NOT NULL,

    PRIMARY KEY ("ticker", "session_date")
);

-- CreateTable
CREATE TABLE "market_data_benchmark_point" (
    "benchmark" TEXT NOT NULL,
    "point_date" TEXT NOT NULL,
    "value" TEXT NOT NULL,

    PRIMARY KEY ("benchmark", "point_date")
);

-- CreateTable
CREATE TABLE "market_data_sector_classification" (
    "issuer_code" TEXT NOT NULL PRIMARY KEY,
    "economic_sector" TEXT NOT NULL,
    "subsector" TEXT NOT NULL,
    "segment" TEXT NOT NULL,
    "trading_name" TEXT NOT NULL,
    "listing_segment" TEXT
);

-- CreateTable
CREATE TABLE "market_data_data_import" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "imported_at" DATETIME NOT NULL,
    "record_count" INTEGER NOT NULL,
    "parser_version" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "error_message" TEXT
);

-- CreateTable
CREATE TABLE "market_data_import_run" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "status" TEXT NOT NULL,
    "started_at" DATETIME NOT NULL,
    "finished_at" DATETIME
);

-- CreateTable
CREATE TABLE "market_data_import_run_source" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "run_id" TEXT NOT NULL,
    "source" TEXT NOT NULL,
    "result" TEXT NOT NULL,
    "message" TEXT,
    CONSTRAINT "market_data_import_run_source_run_id_fkey" FOREIGN KEY ("run_id") REFERENCES "market_data_import_run" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "market_data_download_validator" (
    "url" TEXT NOT NULL PRIMARY KEY,
    "etag" TEXT,
    "last_modified" TEXT
);

-- CreateTable
CREATE TABLE "market_data_upload_preview" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "file_name" TEXT NOT NULL,
    "stored_path" TEXT NOT NULL,
    "detected_type" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "market_data_ticker_listing_cnpj_idx" ON "market_data_ticker_listing"("cnpj");

-- CreateIndex
CREATE INDEX "market_data_financial_statement_received_at_idx" ON "market_data_financial_statement"("received_at");

-- CreateIndex
CREATE INDEX "market_data_daily_quote_session_date_idx" ON "market_data_daily_quote"("session_date");

-- CreateIndex
CREATE INDEX "market_data_data_import_sha256_result_idx" ON "market_data_data_import"("sha256", "result");

-- CreateIndex
CREATE INDEX "market_data_data_import_imported_at_idx" ON "market_data_data_import"("imported_at");

-- CreateIndex
CREATE INDEX "market_data_import_run_status_idx" ON "market_data_import_run"("status");

-- CreateIndex
CREATE INDEX "market_data_import_run_source_run_id_idx" ON "market_data_import_run_source"("run_id");

-- CreateIndex
CREATE INDEX "market_data_upload_preview_created_at_idx" ON "market_data_upload_preview"("created_at");
