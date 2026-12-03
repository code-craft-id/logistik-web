import { excelResponse } from "@/features/finance/server/excel-response";
import { IdentityError } from "@/features/identity/server/access";
import { currentIdentity } from "@/features/identity/server/context";
import { districtTemplate } from "@/features/imports/server/districts";

export async function GET() {
  return excelResponse("Template_Import_Kecamatan.xlsx", async () => {
    const current = await currentIdentity();
    if (!current) throw new IdentityError("UNAUTHENTICATED", 401);
    return districtTemplate(current.actor);
  });
}
