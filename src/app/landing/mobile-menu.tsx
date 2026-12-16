"use client";

import { ArrowUpRight, Menu, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

const links = [
  { href: "#layanan", label: "Layanan" },
  { href: "#cara-kirim", label: "Cara kirim" },
  { href: "#kontak", label: "Kontak" },
];

export default function MobileMenu({ whatsappUrl }: { whatsappUrl: string }) {
  const [open, setOpen] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="ml-auto hidden max-[760px]:block">
      <button
        ref={buttonRef}
        type="button"
        className="inline-flex min-h-11 items-center gap-2 border border-redlogistik-line px-3 text-base font-semibold text-redlogistik-ink"
        aria-expanded={open}
        aria-controls="menu-ringkas"
        onClick={() => setOpen((value) => !value)}
      >
        {open ? (
          <X size={20} aria-hidden="true" />
        ) : (
          <Menu size={20} aria-hidden="true" />
        )}
        Menu
      </button>
      {open ? (
        <nav
          id="menu-ringkas"
          aria-label="Navigasi ringkas"
          className="absolute inset-x-0 top-full z-10 grid gap-1 border-b border-redlogistik-line bg-redlogistik-paper px-4 pt-2 pb-5"
        >
          {links.map((link) => (
            <a
              key={link.href}
              className="flex min-h-12 items-center border-b border-redlogistik-line text-lg font-semibold text-redlogistik-ink"
              href={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </a>
          ))}
          <a
            className="mt-3 inline-flex min-h-12 items-center justify-between bg-redlogistik-green px-4 text-base font-bold text-white"
            href={whatsappUrl}
            target="_blank"
            rel="noreferrer"
            onClick={() => setOpen(false)}
          >
            Hubungi via WhatsApp <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </nav>
      ) : null}
    </div>
  );
}
