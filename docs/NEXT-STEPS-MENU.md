# Next steps: provider menus not yet in LMS

Status: OBSERVED from the live provider (read-only, 2026-12-15). Nothing here is CONFIRMED business behavior. Decision: D-45 in `docs/PRD.md`.

Sources:

- Provider menu master `index.php/page` (228 rows, Tampil Y/N, parent).
- Provider sidebar as seen by an administrator account.
- Provider Hak Akses Menu (`docs/reference/real-web-group-permissions.md`).
- Mapping to LMS resources: `docs/reference/menu-permission-mapping.md`.

Rule for every item: observe the provider page first (fields, filters, columns, actions), record it as OBSERVED, and stop at `BLOCKED: decision required, D-xx` when a business rule is unknown (AGENTS.md section 7).

## Done in D-45

- Sidebar matches the provider. Menus the provider hides are hidden by default; their routes and data stay.
- Light **Page** (`/daftar-menu`, Sistem Setting > Page): Tampil Y/N per menu, administrators only, audited in `identity_audit_events`.

## Priority 1: visible in the provider sidebar, missing in LMS

| Menu | Provider URL | What to build | Owner | Size |
|---|---|---|---|---|
| History Delete Resi | `history-delete-shipment-status` | Read-only list of deleted AWB / status rows: who, when, reason. Check if `/transactions/void?view=deleted` already covers it; if yes, only link the menu. | Dev 2 | S |
| Persetujuan Tiketing | `approval-ticketing` | Approval list for tickets. Approval logic exists in `src/features/ticketing`; needs its own page. Ticketing is currently disabled in `src/proxy.ts`; re-enable needs the requesting user's go-ahead. | Dev 3 | S |
| Menu Management | `menu-management` | Provider package settings (Variant, Coverage, Deposit Agent, user limit). BLOCKED: no rule for what each Variant unlocks. Skip until decided. | Dev 1 | M |

## Priority 2: hidden in the provider (Tampil=N or hidden parent), missing in LMS

Build only on business request. Each group is a new module with its own decision.

| Group | Provider menus | Notes |
|---|---|---|
| Gudang (warehouse) | sub warehouse, customer warehouse, on site add warehouse, incoming goods, outgoing goods, uom, status warehouse, bin location (koridor, rak, tingkat) | Largest gap. Needs stock model, cardinalities and rules. BLOCKED: new D-xx. |
| Sewa gudang (smu) | sewa gudang inbound, sewa gudang outbound | Warehouse rental billing. Depends on Gudang. |
| Bg Stacks | add bg stacks, print bg stacks | Unknown meaning; observe first. |
| Resi stock | stock resi, inventory resi, manage resi, list awb, monitoring drs | AWB number stock per branch. Touches AWB numbering (Dev 2 contract). |
| Website | website identity, slider, berita, galeri, social media, email, maps, About, Cabang | Public company website content. Out of LMS core; confirm need. |
| Master tambahan | airport, airways, ship, komoditi, merk kendaraan, type truck, global parameter | Simple master CRUD each; komoditi may equal Jenis Barang. |
| Laporan tambahan | report laut, report profit, report user cs, Produktifias Kurir, Rekap Pengantaran, daily report cashier, rek koran, revenue customer (check `/marketing/revenue`) | Each needs a report definition (time zone, date basis, statuses) before build. |
| Keuangan lain | top up saldo, transfer tunai approve, cash receipts/payments journal | Money rules; finance confirmation needed. |
| Lain | tracking dhl, pickup order, complaint, backup, histori transaksi | Observe first; tracking dhl needs an external API decision. |

## Already built in LMS but hidden by default (D-45)

Akunting, Transaksi Agent, Laporan Agen, COD, Report Cod, Laporan Keuntungan, Umur Piutang per Customer, Kantor > Kantor, Kantor > Agen. Show again from Sistem Setting > Page when needed.

## Open

- Provider groups are seeded (D-46). Their rights are a name-based mapping; check each group side by side with the provider before production use.
