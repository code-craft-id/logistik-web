import {
  ArrowRight,
  ArrowUpRight,
  Container,
  Globe2,
  Mail,
  MessageCircle,
  Package,
  Phone,
  Truck,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import DeliveryIllustration from "./delivery-illustration";
import MobileMenu from "./mobile-menu";
import TrackingPanel from "./tracking-panel";

export const metadata: Metadata = {
  title: { absolute: "RED Logistik | Solusi Pengiriman Barang" },
  description:
    "Jelajahi layanan Delivery Express, Trucking, Cargo, serta Export & Import dari RED Logistik.",
};

const WHATSAPP_URL = "https://wa.me/628131600668";
const RATE_URL = "https://www.redlogistik.co.id/cek-tarif";
const PRODUCT_URL = "https://www.redlogistik.co.id/product";

const containerClass =
  "mx-auto w-[calc(100%-64px)] max-w-[1240px] max-[1050px]:w-[calc(100%-40px)] max-[760px]:w-[calc(100%-32px)]";

const primaryAction =
  "inline-flex whitespace-nowrap max-[760px]:px-4 min-h-12 items-center justify-center gap-3 bg-redlogistik-green px-6 text-base font-bold text-white transition-colors duration-150 hover:bg-redlogistik-red motion-reduce:transition-none";

const secondaryAction =
  "inline-flex whitespace-nowrap max-[760px]:px-4 min-h-12 items-center justify-center gap-3 border border-redlogistik-ink px-6 text-base font-bold text-redlogistik-ink transition-colors duration-150 hover:bg-redlogistik-ink hover:text-white motion-reduce:transition-none";

const fieldLabel = "text-xs font-bold tracking-[0.12em] uppercase";

const sectionTitle =
  "m-0 text-[clamp(32px,3.6vw,48px)] leading-[1.08] font-bold tracking-[-0.035em] max-[760px]:text-[30px]";

const services = [
  {
    id: "delivery-express",
    name: "Delivery Express",
    description:
      "Untuk kiriman yang mengutamakan kecepatan dengan biaya tetap efisien.",
    detail: [
      "Reguler, estimasi 2–7 hari lewat darat, laut, atau udara.",
      "Satu Hari Sampai untuk kota besar lewat prioritas udara.",
      "Sameday dalam kota, proses hingga 24 jam.",
    ],
    icon: Package,
  },
  {
    id: "trucking",
    name: "Trucking",
    description: "Door-to-door dan sewa armada, dalam kota maupun luar kota.",
    detail: [
      "Carter truk: Blindvan, CDE, CDD, FUSO, dan wingbox.",
      "Cocok untuk distribusi yang butuh kendaraan khusus.",
    ],
    icon: Truck,
  },
  {
    id: "cargo",
    name: "Cargo",
    description: "Untuk barang dalam jumlah besar lewat jalur darat.",
    detail: [
      "Pilihan kereta api dan truk sesuai kebutuhan.",
      "Lebih ekonomis dan fleksibel untuk volume besar.",
    ],
    icon: Container,
  },
  {
    id: "export-import",
    name: "Export & Import",
    description: "Pengiriman lintas negara untuk kebutuhan perdagangan.",
    detail: [
      "Impor dari luar negeri ke Indonesia.",
      "Ekspor dari Indonesia ke luar negeri.",
    ],
    icon: Globe2,
  },
];

const steps = [
  {
    title: "Pilih layanan",
    text: "Tentukan layanan yang paling sesuai dengan jenis, ukuran, dan tujuan kiriman.",
  },
  {
    title: "Hubungi tim RED",
    text: "Konsultasikan jadwal, armada, dan tarif lewat WhatsApp atau email.",
  },
  {
    title: "Lacak kiriman",
    text: "Pantau status perjalanan barang dengan nomor AWB dari resi Anda.",
  },
];

function Brand() {
  return (
    <Link
      href="/landing"
      className="inline-flex flex-[0_0_auto] items-baseline gap-[3px] text-[25px] font-extrabold tracking-[-0.055em] text-redlogistik-ink max-[760px]:text-[22px]"
      aria-label="RED Logistik, beranda"
    >
      <span className="font-black text-redlogistik-red">RED</span>
      <span
        className="-ml-1 text-[30px] font-black leading-[0.8] tracking-[-0.16em] text-redlogistik-red"
        aria-hidden="true"
      >
        »
      </span>
      <span className="ml-[5px] tracking-[-0.045em]">Logistik</span>
    </Link>
  );
}

const navLink =
  "relative py-2 text-[15px] font-semibold text-redlogistik-ink after:absolute after:bottom-0 after:left-0 after:right-0 after:h-0.5 after:origin-left after:scale-x-0 after:bg-redlogistik-red after:transition-transform after:duration-150 after:content-[''] hover:after:scale-x-100 motion-reduce:after:transition-none";

export default function RedLogistikLandingPage() {
  return (
    <div className="min-h-screen overflow-x-clip bg-redlogistik-paper text-redlogistik-ink [font-family:var(--font-geist-sans,Arial),Helvetica,sans-serif] [&_a]:no-underline selection:bg-redlogistik-red selection:text-white [&_input]:caret-redlogistik-red [&_:is(a,button,input):focus-visible]:outline-[3px] [&_:is(a,button):focus-visible]:outline-redlogistik-red [&_:is(a,button,input):focus-visible]:outline-offset-[3px]">
      <a
        className="absolute left-3 top-3 z-20 h-px w-px overflow-hidden whitespace-nowrap bg-redlogistik-paper text-redlogistik-ink [clip:rect(0,0,0,0)] [clip-path:inset(50%)] focus:h-auto focus:w-auto focus:p-3 focus:[clip:auto] focus:[clip-path:none]"
        href="#konten"
      >
        Lewati ke konten
      </a>

      <header className="sticky top-0 z-[5] border-b border-redlogistik-line bg-redlogistik-paper">
        <div
          className={`${containerClass} relative flex min-h-[72px] items-center justify-between gap-7 max-[760px]:min-h-[64px] max-[760px]:gap-3`}
        >
          <Brand />
          <nav
            className="ml-auto flex items-center gap-[clamp(22px,3vw,44px)] max-[760px]:hidden"
            aria-label="Navigasi utama"
          >
            <a className={navLink} href="#layanan">
              Layanan
            </a>
            <a className={navLink} href="#cara-kirim">
              Cara kirim
            </a>
            <a
              className={navLink}
              href={RATE_URL}
              target="_blank"
              rel="noreferrer"
            >
              Cek tarif
            </a>
            <a className={navLink} href="#kontak">
              Kontak
            </a>
          </nav>
          <a
            className={`${primaryAction} min-h-11 px-5 text-[15px] max-[760px]:hidden`}
            href={WHATSAPP_URL}
            target="_blank"
            rel="noreferrer"
          >
            Hubungi kami <ArrowUpRight size={16} aria-hidden="true" />
          </a>
          <MobileMenu whatsappUrl={WHATSAPP_URL} />
        </div>
      </header>

      <main id="konten" lang="id">
        {/* Hero: headline, tracking and visual. On phones tracking comes right after the headline. */}
        <section
          className="border-b border-redlogistik-line"
          aria-labelledby="hero-title"
        >
          <div
            className={`${containerClass} grid grid-cols-[minmax(0,1fr)_minmax(420px,0.95fr)] gap-x-[clamp(32px,5vw,72px)] gap-y-8 py-[clamp(40px,6vw,80px)] [grid-template-areas:'copy_visual''cta_visual'] max-[1050px]:grid-cols-[minmax(0,1fr)_minmax(340px,0.9fr)] max-[760px]:grid-cols-1 max-[760px]:gap-y-6 max-[760px]:pt-7 max-[760px]:pb-10 max-[760px]:[grid-template-areas:'copy''visual''cta']`}
          >
            <div className="self-end [grid-area:copy]">
              <h1
                className="m-0 max-w-[14ch] text-[clamp(44px,5.2vw,72px)] leading-[1.02] font-extrabold tracking-[-0.04em] max-[760px]:text-[38px]"
                id="hero-title"
              >
                Satu mitra untuk setiap kebutuhan pengiriman.
              </h1>
              <p className="mt-6 max-w-[46ch] text-[clamp(17px,1.4vw,20px)] leading-[1.6] text-redlogistik-muted max-[760px]:mt-4 max-[760px]:text-base">
                Delivery Express, Trucking, Cargo, sampai Export &amp; Import
                untuk kebutuhan usaha Anda.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-4 self-start [grid-area:cta] max-[760px]:grid max-[760px]:grid-cols-2 max-[760px]:gap-3">
              <a className={primaryAction} href="#layanan">
                Lihat layanan <ArrowRight size={18} aria-hidden="true" />
              </a>
              <a
                className={secondaryAction}
                href={RATE_URL}
                target="_blank"
                rel="noreferrer"
              >
                Cek tarif <ArrowUpRight size={18} aria-hidden="true" />
              </a>
            </div>

            <div className="flex min-w-0 flex-col [grid-area:visual]">
              <DeliveryIllustration className="block h-auto w-full border border-redlogistik-ink max-[760px]:hidden" />
              <div className="relative -mt-14 ml-[clamp(16px,4vw,48px)] max-[1050px]:-mt-10 max-[1050px]:ml-4 max-[760px]:m-0">
                <TrackingPanel />
              </div>
            </div>
          </div>
        </section>

        <section
          className={`${containerClass} py-[clamp(56px,7vw,96px)]`}
          id="layanan"
          aria-labelledby="services-title"
        >
          <div className="flex flex-wrap items-end justify-between gap-6 pb-10 max-[760px]:pb-7">
            <div>
              <h2
                className={`${sectionTitle} max-w-[18ch]`}
                id="services-title"
              >
                Pilih layanan sesuai kiriman Anda.
              </h2>
            </div>
            <a
              className="inline-flex min-h-11 items-center gap-2 text-base font-bold text-redlogistik-green hover:text-redlogistik-red"
              href={PRODUCT_URL}
              target="_blank"
              rel="noreferrer"
            >
              Rincian dan ketentuan layanan{" "}
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>

          <ul className="border-t-2 border-redlogistik-ink">
            {services.map((service) => {
              const Icon = service.icon;
              return (
                <li
                  className="grid scroll-mt-24 grid-cols-[minmax(0,0.9fr)_minmax(0,1.3fr)_auto] items-start gap-x-[clamp(24px,4vw,64px)] gap-y-4 border-b border-redlogistik-line py-8 max-[900px]:grid-cols-[minmax(0,1fr)_auto] max-[760px]:grid-cols-1 max-[760px]:py-7"
                  id={service.id}
                  key={service.id}
                >
                  <div className="flex items-center gap-4 max-[900px]:col-span-2 max-[760px]:col-span-1">
                    <span
                      className="grid size-12 shrink-0 place-items-center bg-redlogistik-tint text-redlogistik-green"
                      aria-hidden="true"
                    >
                      <Icon size={26} strokeWidth={1.8} />
                    </span>
                    <h3 className="text-[clamp(24px,2.4vw,32px)] leading-[1.1] font-bold tracking-[-0.03em]">
                      {service.name}
                    </h3>
                  </div>
                  <div className="max-w-[60ch]">
                    <p className="text-[17px] leading-[1.55] text-redlogistik-ink">
                      {service.description}
                    </p>
                    <ul className="mt-3 grid list-disc gap-1.5 pl-5 text-base leading-[1.55] text-redlogistik-muted marker:text-redlogistik-red">
                      {service.detail.map((item) => (
                        <li key={item}>{item}</li>
                      ))}
                    </ul>
                  </div>
                  <a
                    className="inline-flex min-h-11 items-center gap-2 self-center text-base font-bold whitespace-nowrap text-redlogistik-green underline-offset-4 hover:text-redlogistik-red hover:underline max-[760px]:self-start"
                    href={PRODUCT_URL}
                    target="_blank"
                    rel="noreferrer"
                    aria-label={`Lihat detail ${service.name} di situs RED Logistik`}
                  >
                    Lihat detail <ArrowUpRight size={18} aria-hidden="true" />
                  </a>
                </li>
              );
            })}
          </ul>
        </section>

        <section
          className="border-y border-redlogistik-line bg-white"
          id="cara-kirim"
          aria-labelledby="steps-title"
        >
          <div
            className={`${containerClass} grid grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] items-start gap-x-[clamp(32px,6vw,88px)] gap-y-8 py-[clamp(56px,7vw,96px)] max-[900px]:grid-cols-1`}
          >
            <div>
              <h2 className={`${sectionTitle} max-w-[16ch]`} id="steps-title">
                Logistik yang mengikuti cara bisnis bergerak.
              </h2>
              <p className="mt-4 max-w-[52ch] text-[17px] leading-[1.65] text-redlogistik-muted">
                RED Logistik melayani pengiriman express, cargo, trucking, dan
                sewa kendaraan untuk kebutuhan usaha dan bisnis.
              </p>
              <DeliveryIllustration className="mt-8 hidden h-auto w-full border border-redlogistik-ink max-[760px]:block" />
            </div>
            <div>
              <ol className="grid gap-0 border-t border-redlogistik-line">
                {steps.map((step, index) => (
                  <li
                    className="grid grid-cols-[48px_1fr] gap-4 border-b border-redlogistik-line py-5"
                    key={step.title}
                  >
                    <span
                      className="grid size-10 place-items-center bg-redlogistik-red text-base font-bold text-white"
                      aria-hidden="true"
                    >
                      {index + 1}
                    </span>
                    <div>
                      <h3 className="text-lg font-bold">{step.title}</h3>
                      <p className="mt-1 text-base leading-[1.55] text-redlogistik-muted">
                        {step.text}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <section
          className={`${containerClass} my-[clamp(56px,7vw,96px)] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-10 bg-redlogistik-green p-[clamp(28px,5vw,64px)] text-white max-[760px]:grid-cols-1 max-[760px]:gap-7`}
          id="kontak"
          aria-labelledby="contact-title"
        >
          <div>
            <h2 className={`${sectionTitle} max-w-[16ch]`} id="contact-title">
              Ceritakan kebutuhan pengiriman Anda.
            </h2>
            <p className="mt-4 max-w-[48ch] text-[17px] leading-[1.65] text-[#dbe9e1]">
              Tim RED Logistik siap membantu memilih layanan, armada, dan jadwal
              yang sesuai.
            </p>
          </div>
          <div className="grid gap-3 max-[760px]:w-full">
            <a
              className="inline-flex min-h-[52px] items-center justify-between gap-6 bg-redlogistik-red px-6 text-base font-bold text-white transition-colors hover:bg-white hover:text-redlogistik-green"
              href={WHATSAPP_URL}
              target="_blank"
              rel="noreferrer"
            >
              <span className="inline-flex items-center gap-3">
                <MessageCircle size={20} aria-hidden="true" /> Chat via WhatsApp
              </span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
            <a
              className="inline-flex min-h-[52px] items-center justify-between gap-6 border border-white/60 px-6 text-base font-bold text-white transition-colors hover:bg-white hover:text-redlogistik-green"
              href="mailto:support@red-ms.id"
            >
              <span className="inline-flex items-center gap-3">
                <Mail size={20} aria-hidden="true" /> Kirim email
              </span>
              <ArrowUpRight size={18} aria-hidden="true" />
            </a>
          </div>
        </section>
      </main>

      <footer className="border-t border-redlogistik-line">
        <div
          className={`${containerClass} grid grid-cols-[0.8fr_1.2fr] gap-[60px] py-12 max-[1050px]:grid-cols-1 max-[1050px]:gap-8 max-[760px]:py-10`}
        >
          <div>
            <Brand />
            <p className="mt-3 text-base text-redlogistik-muted">
              Jasa pengiriman barang tepat waktu.
            </p>
          </div>
          <div className="grid grid-cols-[1.3fr_0.8fr_0.9fr] gap-6 max-[760px]:grid-cols-1 max-[760px]:gap-5">
            <div>
              <span className={`${fieldLabel} block text-redlogistik-red`}>
                Alamat
              </span>
              <p className="mt-2 text-[15px] leading-[1.6]">
                Ruko Pesona Metropolitan Blok A No. 6, Rawalumbu, Kota Bekasi,
                Jawa Barat.
              </p>
            </div>
            <div>
              <span className={`${fieldLabel} block text-redlogistik-red`}>
                Telepon
              </span>
              <a
                className="mt-1 inline-flex min-h-11 items-center gap-2 text-[15px] hover:text-redlogistik-red"
                href="tel:+628131600668"
              >
                <Phone size={16} aria-hidden="true" /> 0813-1600-668
              </a>
            </div>
            <div>
              <span className={`${fieldLabel} block text-redlogistik-red`}>
                Email
              </span>
              <a
                className="mt-1 inline-flex min-h-11 items-center gap-2 text-[15px] hover:text-redlogistik-red"
                href="mailto:support@red-ms.id"
              >
                <Mail size={16} aria-hidden="true" /> support@red-ms.id
              </a>
            </div>
          </div>
        </div>
        <div
          className={`${containerClass} flex justify-between gap-5 border-t border-redlogistik-line py-4 text-[13px] text-redlogistik-muted max-[760px]:flex-col max-[760px]:gap-1`}
        >
          <span>RED Logistik · Roda Esa Dinamika</span>
          <span>
            Detail layanan dan tarif dapat berubah. Konfirmasi ke tim RED
            Logistik.
          </span>
        </div>
      </footer>
    </div>
  );
}
