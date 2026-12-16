import { z } from "zod";
import { permissionGrantCount, validPermission } from "./permissions";

export const identityId = z
  .union([z.number(), z.string().trim().min(1)])
  .transform((value) => Number(value))
  .pipe(z.number().int().positive().max(2_147_483_647));
const status = z.enum(["ACTIVE", "INACTIVE"]);
const name = z
  .string()
  .trim()
  .min(1, "Nama wajib diisi")
  .max(100, "Nama maksimal 100 karakter");
const username = z
  .string()
  .trim()
  .min(3, "Username minimal 3 karakter")
  .max(30, "Username maksimal 30 karakter")
  .regex(
    /^[a-zA-Z0-9_.]+$/,
    "Username hanya huruf, angka, titik atau garis bawah (tanpa spasi)",
  )
  .toLowerCase();
const password = z
  .string()
  .min(6, "Password minimal 6 karakter")
  .max(128, "Password maksimal 128 karakter");
const email = z
  .email("Email tidak valid, contoh nama@perusahaan.com")
  .max(254, "Email maksimal 254 karakter")
  .toLowerCase();
const branchIds = z
  .array(identityId)
  .max(100)
  .refine(
    (ids) => new Set(ids).size === ids.length,
    "Cabang tidak boleh duplikat",
  );
/** Optional Master Kurir link (Manajemen User "Courier"); null clears it. */
const courierId = identityId.nullable();
/** Optional Manajemen User links (provider Customer, Vendor, Marketing); null clears. */
const linkId = identityId.nullable();
/** Provider "Code Initial": short free code; empty means none. */
const codeInitial = z
  .string()
  .trim()
  .max(20, "Code Initial maksimal 20 karakter")
  .transform((value) => value || null)
  .nullable();
const firstName = z
  .string()
  .trim()
  .min(1, "Nama depan wajib diisi")
  .max(100, "Nama depan maksimal 100 karakter");
const lastName = z
  .string()
  .trim()
  .max(100, "Nama belakang maksimal 100 karakter")
  .transform((value) => value || null)
  .nullable();
/** Provider "Level": recorded only, access still follows the group. */
const level = z.enum(["ADMINISTRATOR", "BRANCH"]).nullable();
const confirmPassword = z.string().max(128).optional();
/** Confirm Password, when sent, must equal the password. */
function passwordsMatch(
  value: { password?: string; confirmPassword?: string },
  ctx: z.RefinementCtx,
) {
  if (
    value.confirmPassword !== undefined &&
    value.confirmPassword !== (value.password ?? "")
  )
    ctx.addIssue({
      code: "custom",
      path: ["confirmPassword"],
      message: "Konfirmasi password tidak sama dengan password",
    });
}
export const loginSchema = z.object({ username, password });
export const userGroupCreateSchema = z.strictObject({
  name: name.max(50),
  description: z.string().trim().max(1000).default(""),
  status: status.default("ACTIVE"),
});
export const userGroupUpdateSchema = z.strictObject({
  name: name.max(50).optional(),
  description: z.string().trim().max(1000).optional(),
  status: status.optional(),
});
/**
 * Tambah User. The form sends firstName/lastName (provider First and Last
 * Name); `name` alone is still accepted and then becomes the first name.
 */
export const userCreateSchema = z
  .strictObject({
    name: name.optional(),
    codeInitial: codeInitial.default(null),
    firstName: firstName.optional(),
    lastName: lastName.default(null),
    username,
    email,
    password,
    confirmPassword,
    groupId: identityId,
    branchIds: branchIds.default([]),
    customerId: linkId.default(null),
    vendorId: linkId.default(null),
    marketingPersonId: linkId.default(null),
    level: level.default(null),
    courierId: courierId.default(null),
    status: status.default("ACTIVE"),
  })
  .superRefine((value, ctx) => {
    if (!value.firstName && !value.name)
      ctx.addIssue({
        code: "custom",
        path: ["firstName"],
        message: "Nama depan wajib diisi",
      });
    passwordsMatch(value, ctx);
  });
export const userUpdateSchema = z
  .strictObject({
    name: name.optional(),
    codeInitial: codeInitial.optional(),
    firstName: firstName.optional(),
    lastName: lastName.optional(),
    username: username.optional(),
    email: email.optional(),
    password: password.optional(),
    confirmPassword,
    groupId: identityId.optional(),
    branchIds: branchIds.optional(),
    customerId: linkId.optional(),
    vendorId: linkId.optional(),
    marketingPersonId: linkId.optional(),
    level: level.optional(),
    courierId: courierId.optional(),
    status: status.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.password !== undefined) passwordsMatch(value, ctx);
    else if (value.confirmPassword)
      ctx.addIssue({
        code: "custom",
        path: ["confirmPassword"],
        message: "Isi password baru dulu",
      });
  });
export const listQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
  status: status.optional(),
  groupId: identityId.optional(),
});
/** Customer, Vendor and Marketing choices for Manajemen User. */
export const linkOptionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(100).optional(),
});
/** Courier choices for Manajemen User; exceptUserId keeps the edited user's own link. */
export const courierOptionsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100_000).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(50),
  search: z.string().trim().max(100).optional(),
  exceptUserId: identityId.optional(),
});
export const permissionCreateSchema = z
  .strictObject({
    groupId: identityId,
    action: z.string().min(1).max(50),
    resource: z.string().min(1).max(100),
  })
  .refine(validPermission, "Hak akses tidak dikenal");
export const permissionMatrixSchema = z
  .strictObject({
    groupId: identityId,
    permissions: z
      .array(
        z
          .strictObject({
            resource: z.string().min(1).max(100),
            action: z.string().min(1).max(50),
            granted: z.boolean(),
          })
          .refine(validPermission, "Hak akses tidak dikenal"),
      )
      .max(permissionGrantCount),
  })
  .refine(
    (value) =>
      new Set(
        value.permissions.map((grant) => `${grant.resource}:${grant.action}`),
      ).size === value.permissions.length,
    "Hak akses tidak boleh duplikat",
  );

/** Sidebar Tampil toggle; the key is checked against the live menu inventory. */
export const menuVisibilitySchema = z.strictObject({
  key: z.string().trim().min(1).max(200),
  visible: z.boolean(),
});
