import "server-only";
import { destroyImage, UploadError, uploadWebp } from "@/lib/cloudinary";
import { IdentityError } from "./access";
import { identityAction } from "./action";
import { identityService } from "./context";

/**
 * Manajemen User "Foto" (OBSERVED in the provider Tambah User form). Access is
 * checked before the upload uses Cloudinary quota; the replaced image is
 * removed after the save, and the new one again if the save fails.
 */
export async function saveUserPhoto(userId: string, file: unknown) {
  const id = await identityAction(() =>
    identityService.assertPhotoTarget(userId),
  );
  if (!(file instanceof File) || file.size === 0)
    throw new IdentityError("INVALID_INPUT", 400, "File foto kosong.", {
      photo: "File foto kosong",
    });
  let image: { url: string; publicId: string };
  try {
    image = await uploadWebp(file, "lms/users");
  } catch (error) {
    if (error instanceof UploadError)
      throw new IdentityError("UPLOAD_FAILED", 400, error.message, {
        photo: error.message,
      });
    throw error;
  }
  try {
    const { previousPublicId } = await identityAction(() =>
      identityService.setUserPhoto(id, image),
    );
    if (previousPublicId) await destroyImage(previousPublicId);
    return { image: image.url };
  } catch (error) {
    await destroyImage(image.publicId);
    throw error;
  }
}

/** Removes the Foto of a user, then its Cloudinary image. */
export async function removeUserPhoto(userId: string) {
  const { previousPublicId } = await identityAction(() =>
    identityService.setUserPhoto(userId, null),
  );
  if (previousPublicId) await destroyImage(previousPublicId);
  return { image: null };
}
