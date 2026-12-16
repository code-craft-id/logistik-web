import { identityResponse } from "@/features/identity/server/http";
import { getCouriersForAssignment } from "../../actions";
export async function GET(request: Request) {
  return identityResponse(() =>
    getCouriersForAssignment(
      Object.fromEntries(new URL(request.url).searchParams),
    ),
  );
}
