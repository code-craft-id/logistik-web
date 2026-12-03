-- AlterTable
ALTER TABLE "regencies" ADD COLUMN     "branch_id" INTEGER,
ADD COLUMN     "initial_airport" VARCHAR(10),
ADD COLUMN     "province_id" INTEGER;

-- CreateIndex
CREATE INDEX "regencies_province_id_idx" ON "regencies"("province_id");

-- CreateIndex
CREATE INDEX "regencies_branch_id_idx" ON "regencies"("branch_id");

-- AddForeignKey
ALTER TABLE "regencies" ADD CONSTRAINT "regencies_province_id_fkey" FOREIGN KEY ("province_id") REFERENCES "provinces"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

-- AddForeignKey
ALTER TABLE "regencies" ADD CONSTRAINT "regencies_branch_id_fkey" FOREIGN KEY ("branch_id") REFERENCES "branches"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;
