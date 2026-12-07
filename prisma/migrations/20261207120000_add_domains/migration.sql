-- CreateTable
CREATE TABLE "domains" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "expiresOn" DATE NOT NULL,
    "contact" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "domains_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "domains_name_key" ON "domains"("name");

-- Domínios já registrados
INSERT INTO "domains" ("id", "name", "expiresOn", "updatedAt") VALUES
    (gen_random_uuid()::text, 'fut11x.com.br', '2026-09-26', CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'nullphr.com.br', '2026-12-22', CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'mobixtec.com.br', '2027-12-07', CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'nulldev.com.br', '2027-04-02', CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'ranchocapivari.com.br', '2027-06-01', CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'saideirapdv.com.br', '2027-10-12', CURRENT_TIMESTAMP),
    (gen_random_uuid()::text, 'scopeflow.dev.br', '2027-04-30', CURRENT_TIMESTAMP);
