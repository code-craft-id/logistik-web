import type { Metadata } from "next";
import Form from "next/form";
import { redirect } from "next/navigation";
import { EmptyState } from "@/components/patterns/content-state";
import { FormDialog } from "@/components/patterns/form-dialog";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { permits } from "@/features/identity/permissions";
import { currentIdentity } from "@/features/identity/server/context";
import { decideTopUpAction } from "@/features/modul/actions";
import {
  ModulHeader,
  one,
  rupiah,
  selectClass,
} from "@/features/modul/components/page-bits";
import { TopUpRequestDialog } from "@/features/organization/components/top-up-request";
import {
  depositHistory,
  topUpAccountChoices,
  topUpRequests,
} from "@/features/organization/server/agent-deposit";
import { businessDateTimeString } from "@/lib/date/business-date";

export const metadata: Metadata = { title: "History Deposit Agent" };

// Session- and query-dependent page; blocking render.
export const instant = false;

const STATUS: Record<string, string> = {
  PENDING: "Menunggu persetujuan",
  APPROVED: "Disetujui",
  REJECTED: "Ditolak",
};

const KIND: Record<string, string> = {
  TOPUP: "Debit Saldo",
  AWB: "Pemakaian AWB",
  VOID: "Pengembalian Void",
};

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const current = await currentIdentity();
  if (!current) redirect("/login");
  if (!permits(current.actor, "view", "agent"))
    return (
      <EmptyState
        title="Akses ditolak"
        description="Grup Anda belum memiliki hak lihat Agen. Minta admin menambahkannya di Hak Akses Menu."
      />
    );
  const query = await searchParams;
  const requested = Number(one(query.agentId));
  const { agents, agent, rows } = await depositHistory(
    current.actor,
    Number.isInteger(requested) ? requested : null,
  );
  const canTopUp = permits(current.actor, "update", "agent");
  const canDecide = permits(current.actor, "post", "journal");
  const [requests, accounts] = await Promise.all([
    topUpRequests(current.actor, agent?.id ?? null),
    topUpAccountChoices(current.actor),
  ]);
  const pick = (
    name: string,
    label: string,
    options: { id: number; code: string; name: string }[],
    empty: string,
  ) => (
    <label className="grid gap-1 text-sm font-medium">
      {label}
      <select name={name} defaultValue="" className={selectClass}>
        <option value="">{empty}</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.code} | {o.name}
          </option>
        ))}
      </select>
    </label>
  );
  return (
    <div className="min-w-0 space-y-5">
      <ModulHeader
        title={`History Pemakaian Deposit Agent${agent ? ` - ${agent.name}` : ""}`}
        info="Semua perubahan saldo deposit agen: Debit Saldo (diajukan dengan bukti transfer, disetujui user keuangan lain), Pemakaian AWB (Grand Total dikurangi komisi agen) dan Pengembalian Void. Saldo Akhir = Saldo Sebelumnya + Jumlah + Komisi Agent."
      />
      <Form
        action="/agent-deposit"
        className="flex flex-wrap items-end gap-3 rounded-lg border bg-background p-4"
      >
        <label className="grid min-w-64 gap-1 text-sm font-medium">
          Agen
          <select
            name="agentId"
            defaultValue={agent?.id ?? ""}
            className={selectClass}
          >
            <option value="">Pilih Agent…</option>
            {agents.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </label>
        <Button type="submit" variant="outline" className="min-h-11">
          Tampilkan
        </Button>
      </Form>
      {agent && (
        <section className="grid gap-4 rounded-lg border bg-background p-4 sm:grid-cols-[1fr_auto]">
          <p className="text-lg font-semibold">
            Saldo Akhir: Rp {rupiah(agent.balance.toString())}
            <span className="block text-sm font-normal text-muted-foreground">
              Komisi {agent.commissionRate.toString()}% dari Grand Total AWB
            </span>
          </p>
          {canTopUp && (
            <div>
              <TopUpRequestDialog agentId={agent.id} agentName={agent.name} />
            </div>
          )}
        </section>
      )}
      {requests.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-lg font-semibold">Permintaan Debit Saldo</h2>
          <div className="overflow-x-auto rounded-lg border bg-background">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Agen</TableHead>
                  <TableHead className="text-right">Jumlah</TableHead>
                  <TableHead>Bukti Transfer</TableHead>
                  <TableHead>Keterangan</TableHead>
                  <TableHead>Diajukan</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Tindakan</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {requests.map((r) => (
                  <TableRow key={r.id}>
                    <TableCell>{r.agent.name}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {rupiah(r.amount.toString())}
                    </TableCell>
                    <TableCell>
                      <a
                        href={r.proofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-11 items-center text-primary underline underline-offset-4"
                      >
                        {r.reference}
                      </a>
                    </TableCell>
                    <TableCell>{r.note ?? "-"}</TableCell>
                    <TableCell>
                      {r.requestedBy.name}
                      <span className="block text-muted-foreground">
                        {businessDateTimeString(r.createdAt)}
                      </span>
                    </TableCell>
                    <TableCell>
                      {STATUS[r.status] ?? r.status}
                      {r.decidedBy && (
                        <span className="block text-muted-foreground">
                          {r.decidedBy.name}
                          {r.decisionNote ? `: ${r.decisionNote}` : ""}
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      {r.status !== "PENDING" || !canDecide ? (
                        "-"
                      ) : r.requestedById === current.actor.id ? (
                        "Menunggu user lain"
                      ) : (
                        <FormDialog
                          trigger="Putuskan"
                          title={`Debit Saldo ${r.agent.name}`}
                          description={`Rp ${rupiah(r.amount.toString())}, bukti ${r.reference}. Setujui setelah uangnya terlihat di rekening.`}
                          action={decideTopUpAction}
                          buttons={
                            <>
                              <Button
                                type="submit"
                                name="decision"
                                value="REJECT"
                                variant="destructive"
                                className="min-h-11"
                              >
                                Tolak
                              </Button>
                              <Button
                                type="submit"
                                name="decision"
                                value="APPROVE"
                                className="min-h-11"
                              >
                                Setujui
                              </Button>
                            </>
                          }
                        >
                          <input type="hidden" name="id" value={r.id} />
                          {pick(
                            "cashAccountId",
                            "Akun Kas/Bank penerima",
                            accounts.cash,
                            "Pilih akun…",
                          )}
                          {pick(
                            "depositAccountId",
                            "Akun hutang deposit agen",
                            accounts.deposit,
                            "Pilih akun…",
                          )}
                          {pick(
                            "cashflowCategoryId",
                            "Kategori arus kas",
                            accounts.cashflow,
                            "Operasional",
                          )}
                          <label className="grid gap-1 text-sm font-medium">
                            Alasan (wajib bila ditolak)
                            <input
                              name="decisionNote"
                              maxLength={255}
                              className="min-h-11 rounded-md border bg-background px-3"
                            />
                          </label>
                        </FormDialog>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
      {!agent ? (
        <EmptyState
          title="Pilih agen"
          description="Pilih agen untuk melihat saldo dan riwayat deposit."
        />
      ) : rows.length === 0 ? (
        <EmptyState
          title="Belum ada riwayat"
          description="Belum ada perubahan saldo untuk agen ini."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border bg-background">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="text-right">Saldo Sebelumnya</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
                <TableHead className="text-right">Komisi Agent</TableHead>
                <TableHead className="text-right">Saldo Akhir</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Keterangan</TableHead>
                <TableHead>Tgl dibuat</TableHead>
                <TableHead>Dibuat oleh</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((r) => (
                <TableRow key={r.id}>
                  <TableCell className="text-right tabular-nums">
                    {rupiah(r.balanceBefore.toString())}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {rupiah(r.amount.toString())}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {rupiah(r.commission.toString())}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">
                    {rupiah(r.balanceAfter.toString())}
                  </TableCell>
                  <TableCell>{KIND[r.kind] ?? r.kind}</TableCell>
                  <TableCell>{r.note ?? "-"}</TableCell>
                  <TableCell>{businessDateTimeString(r.createdAt)}</TableCell>
                  <TableCell>{r.createdBy?.name ?? "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
