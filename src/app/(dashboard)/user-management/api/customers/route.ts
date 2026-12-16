import { identityResponse } from "@/features/identity/server/http";
import { getCustomersForAssignment } from "../../actions";
export async function GET(request: Request) {
  return identityResponse(() =>
    getCustomersForAssignment(
      Object.fromEntries(new URL(request.url).searchParams),
    ),
  );
}
