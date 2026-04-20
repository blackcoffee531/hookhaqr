CREATE TABLE "HookahModel" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "image" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "HookahModel_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "HookahModel_order_key" ON "HookahModel"("order");
