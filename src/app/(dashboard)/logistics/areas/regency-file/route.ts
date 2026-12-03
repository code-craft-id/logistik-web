import { excelResponse } from "@/features/finance/server/excel-response";
import { IdentityError } from "@/features/identity/server/access";
import { currentIdentity } from "@/features/identity/server/context";
import { regencyTemplate } from "@/features/imports/server/regencies";

export async function GET() {
  return excelResponse("Template_Import_Kabupaten.xlsx", async () => {
    const current = await currentIdentity();
    if (!current) throw new IdentityError("UNAUTHENTICATED", 401);
    return regencyTemplate(current.actor);
  });
}
