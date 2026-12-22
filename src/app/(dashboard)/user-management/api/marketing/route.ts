import { identityResponse } from "@/features/identity/server/http";
import { getMarketingForAssignment } from "../../actions";
export async function GET(request: Request) {
  return identityResponse(() =>
    getMarketingForAssignment(
      Object.fromEntries(new URL(request.url).searchParams),
    ),
  );
}
