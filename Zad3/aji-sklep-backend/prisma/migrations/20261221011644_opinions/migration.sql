-- CreateTable
CREATE TABLE "opinion" (
    "opinion_id" UUID NOT NULL,
    "order_id" UUID NOT NULL,
    "rating" SMALLINT NOT NULL,
    "content" TEXT NOT NULL,
    "creation_date" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "opinion_pkey" PRIMARY KEY ("opinion_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "opinion_order_id_key" ON "opinion"("order_id");

-- AddForeignKey
ALTER TABLE "opinion" ADD CONSTRAINT "opinion_order_id_fkey" FOREIGN KEY ("order_id") REFERENCES "order"("order_id") ON DELETE CASCADE ON UPDATE CASCADE;
