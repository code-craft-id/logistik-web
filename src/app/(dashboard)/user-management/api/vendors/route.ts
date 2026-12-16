import { identityResponse } from "@/features/identity/server/http";
import { getVendorsForAssignment } from "../../actions";
export async function GET(request: Request) {
  return identityResponse(() =>
    getVendorsForAssignment(
      Object.fromEntries(new URL(request.url).searchParams),
    ),
  );
}
