-- Add normalized product subcategories without changing existing product/category data.
CREATE TABLE "Subcategory" (
  "id" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "description" TEXT,
  "categoryId" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "Subcategory_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Product" ADD COLUMN "subcategoryId" TEXT;

CREATE UNIQUE INDEX "Subcategory_categoryId_name_key" ON "Subcategory"("categoryId", "name");
CREATE INDEX "Subcategory_categoryId_name_idx" ON "Subcategory"("categoryId", "name");
CREATE INDEX "Product_categoryId_subcategoryId_idx" ON "Product"("categoryId", "subcategoryId");

ALTER TABLE "Subcategory"
  ADD CONSTRAINT "Subcategory_categoryId_fkey"
  FOREIGN KEY ("categoryId") REFERENCES "Category"("id")
  ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Product"
  ADD CONSTRAINT "Product_subcategoryId_fkey"
  FOREIGN KEY ("subcategoryId") REFERENCES "Subcategory"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;

-- Protect this exposed public-schema table from direct Data API access.
ALTER TABLE "Subcategory" ENABLE ROW LEVEL SECURITY;
