import { Zoi3Wordmark } from "@/components/brand/zoi3-wordmark";
import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "zoi3 · Quote to invoice, under your brand",
};

const quoteRows = [
  { service: "Express Worldwide", cost: "1,284.00", price: "1,560.00", margin: "+276.00" },
  { service: "Express Saver", cost: "948.00", price: "1,360.00", margin: "+412.00", pick: true },
  { service: "Economy Select", cost: "702.00", price: "980.00", margin: "+278.00" },
];

const pillars = [
  {
    title: "See the margin before you book",
    body: "Every quote shows carrier cost, your price and the difference. Weight adjustments are matched to the shipment and rebilled, not absorbed.",
  },
  {
    title: "Pricing you can plan around",
    body: "A published platform fee. No per-module packs, no surprise renewals, no percentage of your postage.",
  },
  {
    title: "Your customers and your data",
    body: "You hold the carrier contracts and the customer relationships. Export everything, any time, in plain files.",
  },
  {
    title: "People who answer",
    body: "Onboarding with someone who has run a shipping desk, and support after go-live from the same team.",
  },
];

const steps = [
  ["01", "Quote", "Rate cards by customer, zone and weight, with fuel and surcharges applied."],
  ["02", "Book", "Labels and pickups on your own DHL, FedEx and UPS accounts."],
  ["03", "Track", "One timeline per shipment on your own tracking page."],
  ["04", "Bill", "Month-end invoices per customer, adjustments included."],
];

const surfaces = [
  ["Customer portal and booking", "Your brand", "Your domain"],
  ["Tracking page and emails", "Your brand", "Your domain and sender"],
  ["Invoices and labels", "Your brand", "Your company details"],
  ["Operations console", "Your brand", "“Console by zoi3” in the footer"],
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-brand-stone text-brand-forest">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
        <Zoi3Wordmark className="text-[28px]" />
        <nav className="flex items-center gap-5 text-[13px] sm:gap-8">
          <a href="#how" className="hidden hover:underline md:inline">How it works</a>
          <a href="#brand" className="hidden hover:underline md:inline">White label</a>
          <Link href="/login" className="hover:underline">Customer</Link>
          <Link href="/admin/login" className="hover:underline">Operations</Link>
          <a href="#contact" className="rounded-md bg-brand-forest px-4 py-2 font-medium text-brand-stone hover:opacity-90">Talk to us</a>
        </nav>
      </header>

      <section className="mx-auto grid max-w-6xl gap-12 px-6 pb-20 pt-10 lg:grid-cols-[1.05fr_.95fr] lg:items-center">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] opacity-70">For logistics companies that sell shipping</p>
          <h1 className="mt-5 font-serif text-[56px] font-medium leading-[1.02] tracking-[-0.03em] sm:text-[68px]">
            Quote to invoice, under your&nbsp;brand.
          </h1>
          <p className="mt-6 max-w-lg text-[17px] leading-relaxed opacity-85">
            zoi3 runs the booking, tracking and billing behind your shipping business. Your customers see your name. You see the margin on every shipment.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#contact" className="rounded-md bg-brand-forest px-5 py-3 text-sm font-medium text-brand-stone hover:opacity-90">Book a walkthrough</a>
            <a href="#how" className="rounded-md border border-brand-forest/30 px-5 py-3 text-sm font-medium hover:border-brand-forest">See how it works</a>
          </div>
        </div>

        <div className="rounded-md border border-brand-forest/15 bg-brand-sheet">
          <div className="flex items-center justify-between border-b border-brand-forest/15 px-4 py-3">
            <span className="flex items-center gap-2 text-sm font-semibold">
              <span className="grid size-6 place-items-center rounded bg-[#2d4a8a] text-[11px] text-white">Y</span>
              Your Brand
            </span>
            <span className="font-mono text-[11px] opacity-60">ship.yourbrand.com/quote</span>
          </div>
          <div className="grid grid-cols-3 border-b border-brand-forest/15 font-mono text-xs">
            {[
              ["Route", "HKG → LAX"],
              ["Weight", "12.5 kg"],
              ["Pieces", "3"],
            ].map(([label, value], index) => (
              <div key={label} className={`px-4 py-3 ${index > 0 ? "border-l border-brand-forest/15" : ""}`}>
                <b className="block text-[9.5px] font-medium uppercase opacity-60">{label}</b>
                {value}
              </div>
            ))}
          </div>
          <table className="w-full font-mono text-[12.5px] tabular-nums">
            <thead>
              <tr className="text-left text-[10px] uppercase">
                <th className="px-4 py-2 font-medium">Service</th>
                <th className="px-2 py-2 text-right font-medium">Cost</th>
                <th className="px-2 py-2 text-right font-medium">Price</th>
                <th className="px-4 py-2 text-right font-medium">Margin</th>
              </tr>
            </thead>
            <tbody>
              {quoteRows.map((row) => (
                <tr key={row.service} className={`border-t border-brand-forest/10 ${row.pick ? "bg-brand-sage/50" : ""}`}>
                  <td className="px-4 py-2.5 font-sans text-[13px]">{row.service}</td>
                  <td className="px-2 py-2.5 text-right opacity-70">{row.cost}</td>
                  <td className="px-2 py-2.5 text-right">{row.price}</td>
                  <td className="px-4 py-2.5 text-right font-medium">{row.margin} ▲</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-between border-t border-brand-forest/15 px-4 py-2.5 font-mono text-[10.5px] opacity-60">
            <span>Rate card KA-2026Q4 · fuel 18.5%</span>
            <span>HKD</span>
          </div>
        </div>
      </section>

      <section className="border-y border-brand-forest/15 bg-brand-sheet">
        <div className="mx-auto grid max-w-6xl md:grid-cols-4">
          {pillars.map((pillar, index) => (
            <div key={pillar.title} className={`px-6 py-10 ${index > 0 ? "border-t border-brand-forest/15 md:border-l md:border-t-0" : ""}`}>
              <p className="font-mono text-[11px] opacity-60">0{index + 1}</p>
              <h2 className="mt-3 font-serif text-[22px] font-medium leading-tight">{pillar.title}</h2>
              <p className="mt-3 text-[14px] leading-relaxed opacity-80">{pillar.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl px-6 py-20">
        <h2 className="font-serif text-[38px] font-medium tracking-[-0.02em]">One record from quote to invoice.</h2>
        <p className="mt-3 max-w-xl text-[15px] leading-relaxed opacity-80">The price you quoted is the price you bill, and the carrier&apos;s invoice is checked against both.</p>
        <div className="mt-10 grid border-[1.5px] border-brand-forest bg-brand-sheet md:grid-cols-4">
          {steps.map(([number, title, body], index) => (
            <div key={title} className={`p-5 ${index > 0 ? "border-t-[1.5px] border-brand-forest md:border-l-[1.5px] md:border-t-0" : ""}`}>
              <p className="font-mono text-[10px] uppercase opacity-60">Field {number}</p>
              <p className="mt-2 text-lg font-semibold">{title}</p>
              <p className="mt-2 text-[13.5px] leading-relaxed opacity-80">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="brand" className="bg-brand-forest text-brand-stone">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[.8fr_1.2fr]">
          <div>
            <h2 className="font-serif text-[38px] font-medium leading-tight tracking-[-0.02em]">Your name on every screen your customers see.</h2>
            <p className="mt-4 text-[15px] leading-relaxed opacity-80">
              Each company on zoi3 gets its own logo, colours, domain and sender address. Customers never see zoi3 unless you choose to show it.
            </p>
          </div>
          <table className="w-full text-[14px]">
            <thead className="text-brand-stone/60">
              <tr className="border-b border-brand-stone/20 text-left text-[10.5px] uppercase">
                <th className="py-2 font-medium">Surface</th>
                <th className="py-2 font-medium">Brand</th>
                <th className="py-2 font-medium">Details</th>
              </tr>
            </thead>
            <tbody>
              {surfaces.map(([surface, brand, detail]) => (
                <tr key={surface} className="border-b border-brand-stone/15">
                  <td className="py-3.5 pr-4">{surface}</td>
                  <td className="py-3.5 pr-4 font-medium">{brand}</td>
                  <td className="py-3.5 opacity-75">{detail}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section id="carriers" className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-2">
        <div>
          <h2 className="font-serif text-[34px] font-medium tracking-[-0.02em]">Your carrier contracts, connected.</h2>
          <p className="mt-4 text-[15px] leading-relaxed opacity-80">
            zoi3 connects the accounts you already hold. We don&apos;t resell rates or stand between you and your carriers, so your negotiated prices stay yours.
          </p>
          <p className="mt-6 font-mono text-[13px]">DHL Express · FedEx · UPS · more on request</p>
          <p className="mt-2 text-xs opacity-60">Carrier names are trademarks of their owners and are used only to describe compatibility.</p>
        </div>
        <div className="grid content-start gap-6 sm:grid-cols-2">
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] opacity-60">We are</h3>
            <ul className="mt-3 space-y-2 text-[14.5px]">
              <li>Software for the shipping desk</li>
              <li>Specific about cost and margin</li>
              <li>One platform, each company kept apart</li>
            </ul>
          </div>
          <div>
            <h3 className="font-mono text-[11px] uppercase tracking-[0.12em] opacity-60">We are not</h3>
            <ul className="mt-3 space-y-2 text-[14.5px] opacity-80">
              <li>A carrier or a rate reseller</li>
              <li>A brand your customers have to learn</li>
              <li>An AI promise</li>
            </ul>
          </div>
        </div>
      </section>

      <section id="contact" className="border-t border-brand-forest/15 bg-brand-sheet">
        <div className="mx-auto grid max-w-6xl gap-10 px-6 py-16 lg:grid-cols-[1fr_420px] lg:items-center">
          <div>
            <h2 className="font-serif text-[34px] font-medium tracking-[-0.02em]">Walk through your own month-end.</h2>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed opacity-80">Bring a rate card and last month&apos;s carrier invoice. We&apos;ll show you the margin zoi3 would have shown you.</p>
          </div>
          <form className="grid gap-3">
            <input className="h-11 rounded-md border border-brand-forest/20 bg-brand-stone px-3 text-sm placeholder:text-brand-forest/50" placeholder="Work email" type="email" />
            <input className="h-11 rounded-md border border-brand-forest/20 bg-brand-stone px-3 text-sm placeholder:text-brand-forest/50" placeholder="Company" />
            <button type="button" className="h-11 rounded-md bg-brand-forest text-sm font-medium text-brand-stone hover:opacity-90">Request a walkthrough</button>
          </form>
        </div>
      </section>

      <footer className="mx-auto flex max-w-6xl flex-col gap-4 px-6 py-10 text-[12.5px] sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Zoi3Wordmark className="text-[24px]" />
          <p className="mt-3 max-w-sm opacity-70">zoi3 is Cantonese for “to carry”. Say “zoy”, like “boy”; the 3 is the tone.</p>
        </div>
        <p className="opacity-60">© 2026 Senxture</p>
      </footer>
    </div>
  );
}
