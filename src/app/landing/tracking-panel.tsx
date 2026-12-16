"use client";

import { ArrowUpRight, ScanLine } from "lucide-react";
import { type FormEvent, useState } from "react";

const TRACKING_URL = "https://www.redlogistik.co.id/tracking";

const visuallyHiddenClass =
  "absolute h-px w-px overflow-hidden whitespace-nowrap [clip:rect(0,0,0,0)] [clip-path:inset(50%)]";

export default function TrackingPanel() {
  const [awb, setAwb] = useState("");
  const [message, setMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = awb.trim();

    if (!value) {
      setMessage("Masukkan nomor AWB terlebih dahulu.");
      return;
    }

    const trackingWindow = window.open(TRACKING_URL, "_blank");
    if (trackingWindow) trackingWindow.opener = null;
    const nextStep = trackingWindow
      ? "Halaman tracking dibuka. "
      : "Popup diblokir. Buka halaman tracking melalui tautan di bawah. ";

    try {
      await navigator.clipboard.writeText(value);
      setMessage(
        `${nextStep}Nomor AWB disalin, lalu tempelkan pada kolom tracking.`,
      );
    } catch {
      setMessage(
        `${nextStep}Salin nomor AWB dari kolom ini, lalu tempelkan pada halaman tracking.`,
      );
    }
  }

  return (
    <section
      className="border border-redlogistik-ink bg-redlogistik-green p-[clamp(22px,2.6vw,34px)] text-white max-[760px]:p-5"
      aria-labelledby="tracking-title"
    >
      <div className="flex items-center justify-between gap-3">
        <h2
          className="m-0 text-[clamp(26px,2.4vw,34px)] leading-[1.1] font-bold tracking-[-0.03em] max-[760px]:text-2xl"
          id="tracking-title"
        >
          Lacak kiriman
        </h2>
        <ScanLine size={22} aria-hidden="true" className="text-[#cfe3d8]" />
      </div>
      <p className="mt-2 text-base leading-[1.5] text-[#e0eee7] max-[760px]:text-[15px]">
        Masukkan nomor AWB dari resi Anda.
      </p>
      <form
        className="mt-4 grid grid-cols-[minmax(0,1fr)_auto] gap-2 max-[420px]:grid-cols-1"
        onSubmit={handleSubmit}
      >
        <label className={visuallyHiddenClass} htmlFor="redlogistik-awb">
          Nomor AWB
        </label>
        <input
          className="min-h-[52px] w-full min-w-0 rounded-none border border-[#b9ccc2] bg-white px-4 text-base text-redlogistik-ink placeholder:text-[#5d6b64] focus-visible:outline-[3px] focus-visible:outline-white focus-visible:outline-offset-[3px]"
          autoComplete="off"
          inputMode="text"
          id="redlogistik-awb"
          name="awb"
          onChange={(event) => {
            setAwb(event.currentTarget.value);
            setMessage("");
          }}
          placeholder="Nomor AWB"
          required
          spellCheck={false}
          value={awb}
        />
        <button
          className="inline-flex min-h-[52px] items-center justify-center gap-2.5 rounded-none border border-redlogistik-red bg-redlogistik-red px-6 text-base font-bold text-white transition-colors hover:bg-[#aa2925] focus-visible:outline-[3px] focus-visible:outline-white focus-visible:outline-offset-[3px] motion-reduce:transition-none"
          type="submit"
        >
          Lacak <ArrowUpRight size={18} aria-hidden="true" />
        </button>
      </form>
      <p
        className="mt-3 text-sm leading-[1.5] text-[#e0eee7]"
        aria-live="polite"
      >
        {message ||
          "Status kiriman tampil di situs tracking resmi RED Logistik. Nomor AWB Anda kami salin otomatis."}
      </p>
    </section>
  );
}
