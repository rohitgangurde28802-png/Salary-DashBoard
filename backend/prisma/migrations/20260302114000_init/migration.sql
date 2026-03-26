-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" TEXT NOT NULL DEFAULT 'EMPLOYEE',
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "refresh_tokens" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "token" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "expires_at" DATETIME NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "refresh_tokens_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "tax_slabs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "fy_year" TEXT NOT NULL,
    "regime" TEXT NOT NULL,
    "min_income" REAL NOT NULL,
    "max_income" REAL,
    "rate" REAL NOT NULL,
    "cess_rate" REAL NOT NULL DEFAULT 4,
    "surcharge_threshold" REAL,
    "standard_deduction" REAL NOT NULL DEFAULT 75000,
    "rebate_limit" REAL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "professional_tax" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "state_code" TEXT NOT NULL,
    "state_name" TEXT NOT NULL,
    "min_salary" REAL NOT NULL,
    "max_salary" REAL,
    "monthly_tax" REAL NOT NULL
);

-- CreateTable
CREATE TABLE "pincodes" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "pincode" TEXT NOT NULL,
    "locality" TEXT NOT NULL,
    "district" TEXT NOT NULL,
    "state" TEXT NOT NULL,
    "region" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "salary_benchmarks" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "role_title" TEXT NOT NULL,
    "experience_min" INTEGER NOT NULL,
    "experience_max" INTEGER NOT NULL,
    "location_id" TEXT NOT NULL,
    "percentile_25" REAL NOT NULL,
    "percentile_50" REAL NOT NULL,
    "percentile_75" REAL NOT NULL,
    "source" TEXT NOT NULL,
    "confidence_score" REAL NOT NULL,
    "effective_date" DATETIME NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "salary_benchmarks_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "pincodes" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "salary_analyses" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "gross_salary" REAL NOT NULL,
    "basic" REAL NOT NULL,
    "hra" REAL NOT NULL,
    "da" REAL NOT NULL,
    "special_allowances" REAL NOT NULL,
    "pf_employee" REAL NOT NULL,
    "pf_employer" REAL NOT NULL,
    "professional_tax" REAL NOT NULL,
    "income_tax" REAL NOT NULL,
    "cess" REAL NOT NULL,
    "surcharge" REAL NOT NULL DEFAULT 0,
    "net_salary" REAL NOT NULL,
    "regime" TEXT NOT NULL,
    "fy_year" TEXT NOT NULL,
    "location_id" TEXT,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "salary_analyses_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "salary_analyses_location_id_fkey" FOREIGN KEY ("location_id") REFERENCES "pincodes" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "resume_data" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "raw_text" TEXT,
    "extracted_roles" TEXT,
    "extracted_skills" TEXT,
    "experience_years" REAL,
    "status" TEXT NOT NULL DEFAULT 'PROCESSING',
    "parsed_at" DATETIME,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "resume_data_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "user_id" TEXT,
    "action" TEXT NOT NULL,
    "entity_type" TEXT,
    "entity_id" TEXT,
    "old_value" TEXT,
    "new_value" TEXT,
    "ip_address" TEXT,
    "timestamp" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "audit_logs_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "data_refresh_logs" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "source" TEXT NOT NULL,
    "records_updated" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "details" TEXT,
    "started_at" DATETIME NOT NULL,
    "completed_at" DATETIME
);

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "refresh_tokens_token_key" ON "refresh_tokens"("token");

-- CreateIndex
CREATE UNIQUE INDEX "tax_slabs_fy_year_regime_min_income_key" ON "tax_slabs"("fy_year", "regime", "min_income");

-- CreateIndex
CREATE INDEX "pincodes_pincode_idx" ON "pincodes"("pincode");

-- CreateIndex
CREATE INDEX "pincodes_state_idx" ON "pincodes"("state");

-- CreateIndex
CREATE INDEX "salary_benchmarks_role_title_location_id_idx" ON "salary_benchmarks"("role_title", "location_id");

-- CreateIndex
CREATE INDEX "audit_logs_user_id_idx" ON "audit_logs"("user_id");

-- CreateIndex
CREATE INDEX "audit_logs_action_idx" ON "audit_logs"("action");

-- CreateIndex
CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");
