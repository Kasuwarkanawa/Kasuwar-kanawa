-- Prevent a bank transfer reference from being attached to more than one order.
ALTER TABLE "Order" ADD COLUMN "paymentReference" TEXT;
CREATE UNIQUE INDEX "Order_paymentReference_key" ON "Order"("paymentReference");
