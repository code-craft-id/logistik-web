import { ImageResponse } from "next/og";

// Share preview for WhatsApp, Facebook, LinkedIn and X. Built once at build
// time from fixed brand text, so it needs no database or font file.
export const alt = "RED Logistik, solusi pengiriman barang";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ink = "#172334";
const red = "#c9342f";
const green = "#0f5c4c";
const paper = "#f7f6f0";

export default function Image() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "72px 80px",
        background: paper,
        color: ink,
        borderBottom: `24px solid ${green}`,
      }}
    >
      <div style={{ display: "flex", alignItems: "baseline", fontSize: 64 }}>
        <span style={{ color: red, fontWeight: 900 }}>RED»</span>
        <span style={{ marginLeft: 14, fontWeight: 800 }}>Logistik</span>
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 76,
          fontWeight: 800,
          lineHeight: 1.05,
          letterSpacing: "-0.03em",
          maxWidth: 940,
        }}
      >
        Satu mitra untuk setiap kebutuhan pengiriman.
      </div>
      <div style={{ display: "flex", fontSize: 32, color: "#526176" }}>
        Delivery Express · Trucking · Cargo · Export &amp; Import
      </div>
    </div>,
    size,
  );
}
