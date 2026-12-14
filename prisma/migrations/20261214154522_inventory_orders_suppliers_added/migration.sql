CREATE EXTENSION IF NOT EXISTS citext;
/*
  Warnings:

  - You are about to drop the column `supplier_id` on the `Inventory` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[name]` on the table `Inventory` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `unit_rate` to the `Order` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "Inventory" DROP CONSTRAINT "Inventory_supplier_id_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_item_id_fkey";

-- DropForeignKey
ALTER TABLE "Order" DROP CONSTRAINT "Order_supplier_id_fkey";

-- DropIndex
DROP INDEX "Inventory_name_supplier_id_key";

-- AlterTable
ALTER TABLE "Inventory" DROP COLUMN "supplier_id",
ALTER COLUMN "name" SET DATA TYPE CITEXT;

-- AlterTable
ALTER TABLE "Order" ADD COLUMN     "unit_rate" DECIMAL(10,2) NOT NULL;

-- AlterTable
ALTER TABLE "Supplier" ALTER COLUMN "name" SET DATA TYPE CITEXT;

-- CreateTable
CREATE TABLE "SupplierItem" (
    "supplier_id" INTEGER NOT NULL,
    "item_id" INTEGER NOT NULL,
    "rate" DECIMAL(10,2) NOT NULL,

    CONSTRAINT "SupplierItem_pkey" PRIMARY KEY ("supplier_id","item_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Inventory_name_key" ON "Inventory"("name");

-- AddForeignKey
ALTER TABLE "SupplierItem" ADD CONSTRAINT "SupplierItem_supplier_id_fkey" FOREIGN KEY ("supplier_id") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SupplierItem" ADD CONSTRAINT "SupplierItem_item_id_fkey" FOREIGN KEY ("item_id") REFERENCES "Inventory"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Order" ADD CONSTRAINT "Order_supplier_id_item_id_fkey" FOREIGN KEY ("supplier_id", "item_id") REFERENCES "SupplierItem"("supplier_id", "item_id") ON DELETE RESTRICT ON UPDATE CASCADE;
