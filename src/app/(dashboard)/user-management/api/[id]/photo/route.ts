import type { NextRequest } from "next/server";
import {
  assertSameOrigin,
  identityResponse,
} from "@/features/identity/server/http";
import {
  removeUserPhoto,
  saveUserPhoto,
} from "@/features/identity/server/user-photo";

type Context = { params: Promise<{ id: string }> };
/** Upload or replace the user's Foto (multipart field "file"). */
export async function POST(request: NextRequest, context: Context) {
  return identityResponse(async () => {
    assertSameOrigin(request);
    const { id } = await context.params;
    const form = await request.formData();
    return saveUserPhoto(id, form.get("file"));
  });
}
/** Remove the user's Foto. */
export async function DELETE(request: NextRequest, context: Context) {
  return identityResponse(async () => {
    assertSameOrigin(request);
    return removeUserPhoto((await context.params).id);
  });
}
