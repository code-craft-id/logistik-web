"use server";
import { revalidatePath } from "next/cache";
import { identityAction } from "@/features/identity/server/action";
import { identityService } from "@/features/identity/server/context";

export async function setMenuVisibility(formData: FormData) {
  await identityAction(() =>
    identityService.setMenuVisibility({
      key: formData.get("key"),
      visible: formData.get("visible") === "Y",
    }),
  );
  // Every page's sidebar reads the setting.
  revalidatePath("/", "layout");
}
