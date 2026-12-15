import type { Metadata } from "next";
import { Suspense } from "react";
import { LoadingState } from "@/components/patterns/content-state";
import { PageHeading } from "@/components/patterns/page-heading";
import {
  lockedMenuKeys,
  menuInventory,
  menuKey,
} from "@/components/shell/accessible-navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { IdentityAccess } from "@/features/identity/components/identity-access";
import type { IdentityCapabilities } from "@/features/identity/permissions";
import { identityService } from "@/features/identity/server/context";
import { setMenuVisibility } from "./actions";

export const metadata: Metadata = { title: "Page" };

export default function Page() {
  return (
    <Suspense fallback={<LoadingState />}>
      <IdentityAccess resource="permission">
        <MenuVisibilityTable />
      </IdentityAccess>
    </Suspense>
  );
}

async function MenuVisibilityTable({
  capabilities,
}: {
  capabilities?: IdentityCapabilities;
}) {
  const rows = await identityService.listMenuVisibility();
  const hidden = new Set(
    rows.filter((row) => !row.visible).map((row) => row.menuKey),
  );
  const canEdit = !!capabilities?.administrator;
  const items = menuInventory();
  return (
    <div className="space-y-6">
      <PageHeading
        title="Page"
        description="Atur menu yang tampil di sidebar (Tampil Y/N). Menu yang disembunyikan tetap dibatasi oleh Hak Akses Menu; menyembunyikan menu tidak mencabut akses."
      />
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Nama Menu</TableHead>
            <TableHead>Parent</TableHead>
            <TableHead>Tampil</TableHead>
            {canEdit && <TableHead>Action</TableHead>}
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((item) => {
            const own = !hidden.has(item.key);
            const parts = item.key.split(" / ");
            const parentHidden = parts
              .slice(0, -1)
              .some((_, index) =>
                hidden.has(menuKey(...parts.slice(0, index + 1))),
              );
            return (
              <TableRow key={item.key}>
                <TableCell>
                  <span
                    className={
                      item.depth === 0
                        ? "font-medium"
                        : item.depth === 1
                          ? "pl-4"
                          : "pl-8"
                    }
                  >
                    {item.label}
                  </span>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {item.parent || "-"}
                </TableCell>
                <TableCell>
                  <Badge variant={own ? "secondary" : "outline"}>
                    {own ? "Y" : "N"}
                  </Badge>
                  {own && parentHidden && (
                    <span className="ml-2 text-xs text-muted-foreground">
                      induk disembunyikan
                    </span>
                  )}
                </TableCell>
                {canEdit && (
                  <TableCell>
                    {!(own && lockedMenuKeys.has(item.key)) && (
                      <form action={setMenuVisibility}>
                        <input type="hidden" name="key" value={item.key} />
                        <input
                          type="hidden"
                          name="visible"
                          value={own ? "N" : "Y"}
                        />
                        <Button type="submit" size="sm" variant="outline">
                          {own ? "Sembunyikan" : "Tampilkan"}
                        </Button>
                      </form>
                    )}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
