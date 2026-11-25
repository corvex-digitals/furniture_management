-- CreateEnum
CREATE TYPE "PhotoKind" AS ENUM ('Product', 'InRoom', 'Material', 'Detail');

-- CreateEnum
CREATE TYPE "InquiryType" AS ENUM ('Bespoke', 'CustomSize', 'General');

-- CreateEnum
CREATE TYPE "InquiryStatus" AS ENUM ('New', 'Contacted', 'Converted', 'Closed');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "AuditAction" ADD VALUE 'INQUIRY_CREATED';
ALTER TYPE "AuditAction" ADD VALUE 'INQUIRY_UPDATED';
ALTER TYPE "AuditAction" ADD VALUE 'CONTENT_UPDATED';

-- AlterTable
ALTER TABLE "FinishedProduct" ADD COLUMN     "collectionId" INTEGER,
ADD COLUMN     "dimensions" TEXT,
ADD COLUMN     "finishes" JSONB,
ADD COLUMN     "isMadeToOrder" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "isPublished" BOOLEAN NOT NULL DEFAULT true,
ADD COLUMN     "leadTimeWeeks" INTEGER,
ADD COLUMN     "material" TEXT,
ADD COLUMN     "materialsCare" TEXT,
ADD COLUMN     "shortDescription" TEXT,
ADD COLUMN     "sizeOptions" JSONB,
ADD COLUMN     "slug" TEXT,
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0,
ADD COLUMN     "specs" JSONB;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "orderNumber" TEXT,
ADD COLUMN     "selectedFinish" TEXT,
ADD COLUMN     "selectedSize" TEXT;

-- AlterTable
ALTER TABLE "Photo" ADD COLUMN     "kind" "PhotoKind" NOT NULL DEFAULT 'Product',
ADD COLUMN     "sortOrder" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "Collection" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "imageUrl" TEXT,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Collection_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Inquiry" (
    "id" SERIAL NOT NULL,
    "type" "InquiryType" NOT NULL DEFAULT 'General',
    "name" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "email" TEXT,
    "message" TEXT NOT NULL,
    "productId" INTEGER,
    "userId" INTEGER,
    "status" "InquiryStatus" NOT NULL DEFAULT 'New',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Inquiry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "NewsletterSubscriber" (
    "id" SERIAL NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "unsubscribedAt" TIMESTAMP(3),

    CONSTRAINT "NewsletterSubscriber_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Testimonial" (
    "id" SERIAL NOT NULL,
    "quote" TEXT NOT NULL,
    "author" TEXT NOT NULL,
    "location" TEXT,
    "photoUrl" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Testimonial_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SiteSetting" (
    "key" TEXT NOT NULL,
    "value" JSONB NOT NULL,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "SiteSetting_pkey" PRIMARY KEY ("key")
);

-- CreateIndex
CREATE UNIQUE INDEX "Collection_name_key" ON "Collection"("name");

-- CreateIndex
CREATE UNIQUE INDEX "Collection_slug_key" ON "Collection"("slug");

-- CreateIndex
CREATE INDEX "Inquiry_status_idx" ON "Inquiry"("status");

-- CreateIndex
CREATE UNIQUE INDEX "NewsletterSubscriber_email_key" ON "NewsletterSubscriber"("email");

-- CreateIndex
CREATE UNIQUE INDEX "FinishedProduct_slug_key" ON "FinishedProduct"("slug");

-- CreateIndex
CREATE UNIQUE INDEX "Order_orderNumber_key" ON "Order"("orderNumber");

-- AddForeignKey
ALTER TABLE "FinishedProduct" ADD CONSTRAINT "FinishedProduct_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "Collection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Inquiry" ADD CONSTRAINT "Inquiry_productId_fkey" FOREIGN KEY ("productId") REFERENCES "FinishedProduct"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- ── Data backfill ─────────────────────────────────────────────

-- Storefront room collections
INSERT INTO "Collection" ("name", "slug", "description", "sortOrder", "updatedAt") VALUES
  ('Living',  'living',  'Sofas, lounge chairs and coffee tables for everyday living.', 1, CURRENT_TIMESTAMP),
  ('Dining',  'dining',  'Tables and chairs made for meals and gatherings.',           2, CURRENT_TIMESTAMP),
  ('Bedroom', 'bedroom', 'Beds, wardrobes and bedside storage for restful rooms.',     3, CURRENT_TIMESTAMP),
  ('Storage', 'storage', 'Cabinets, sideboards, fitted kitchens and closets.',         4, CURRENT_TIMESTAMP)
ON CONFLICT ("name") DO NOTHING;

-- Map existing products to a collection by their operational category (best effort; editable in admin)
UPDATE "FinishedProduct" fp SET "collectionId" = c."id"
FROM "Category" cat, "Collection" c
WHERE fp."categoryId" = cat."id" AND fp."collectionId" IS NULL AND (
     (lower(cat."name") IN ('bed', 'bedroom', 'wardrobe', 'closet') AND c."slug" = 'bedroom')
  OR (lower(cat."name") IN ('table', 'chair', 'dining') AND c."slug" = 'dining')
  OR (lower(cat."name") IN ('sofa', 'living', 'tv stand') AND c."slug" = 'living')
  OR (lower(cat."name") IN ('cabinet', 'kitchen', 'storage', 'shelf') AND c."slug" = 'storage')
);

-- URL slugs from product names, de-duplicated with the product id
UPDATE "FinishedProduct" SET "slug" =
  trim(both '-' from regexp_replace(lower("name"), '[^a-z0-9]+', '-', 'g'))
WHERE "slug" IS NULL;
UPDATE "FinishedProduct" fp SET "slug" = fp."slug" || '-' || fp."id"
WHERE fp."slug" = '' OR EXISTS (
  SELECT 1 FROM "FinishedProduct" o WHERE o."slug" = fp."slug" AND o."id" < fp."id"
);

-- Products currently out of stock are made to order instead of hidden
UPDATE "FinishedProduct" SET "isMadeToOrder" = true WHERE "stockQuantity" <= 0;

-- Human-friendly order numbers for existing orders
UPDATE "Order" SET "orderNumber" =
  'AH-' || to_char("createdAt", 'YYYY') || '-' || lpad("id"::text, 5, '0')
WHERE "orderNumber" IS NULL;
