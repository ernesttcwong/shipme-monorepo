import { Badge, Card, PageHeader } from "@/components/ui/ui-kit";
import { demoProfiles, money, shipments } from "@/lib/demo-data";
import { AlertTriangle, ArrowRight, PackagePlus } from "lucide-react";
import Link from "next/link";

const metrics = [
  { label: "Active shipments", value: "06", detail: "4 on schedule" },
  { label: "Delivered · October", value: "28", detail: "+3 vs. September" },
  { label: "Spend · October", value: "HK$12,840", detail: "Billed on 31 Oct" },
  { label: "Average transit", value: "2.8 days", detail: "Express services" },
];

const invoiceLines = [
  { label: "Express Worldwide · 18 shipments", amount: 7420 },
  { label: "International Priority · 7 shipments", amount: 3980 },
  { label: "Economy Select · 3 shipments", amount: 1254 },
  { label: "Weight adjustment · AWB 6000 2210 3871", amount: 186 },
];

export default function UserDashboardPage() {
  const total = invoiceLines.reduce((sum, line) => sum + line.amount, 0);

  return (
    <div className="page-enter space-y-5">
      <PageHeader
        eyebrow="Friday, 30 October"
        title={`Good morning, ${demoProfiles.user.display_name?.split(" ")[0]}.`}
        description="Six shipments are moving. One needs a document from you."
        action={
          <Link href="/dashboard/shipments/new" className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-on-primary transition hover:bg-primary-strong">
            <PackagePlus size={15} /> Create shipment
          </Link>
        }
      />

      <div className="stagger grid grid-cols-2 gap-px overflow-hidden rounded-md border border-line bg-line xl:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="bg-surface px-4 py-3.5">
            <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">{metric.label}</p>
            <p className="mt-1.5 font-mono text-xl font-semibold tabular-nums">{metric.value}</p>
            <p className="mt-0.5 text-xs text-muted">{metric.detail}</p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 rounded-md border border-warning/30 bg-surface px-4 py-3 sm:flex-row sm:items-center">
        <AlertTriangle size={17} className="shrink-0 text-warning" />
        <div className="flex-1">
          <p className="text-[13px] font-semibold">Commercial invoice needed for AWB 5820 9134</p>
          <p className="text-xs text-muted">Sydney customs is holding the shipment until the invoice is uploaded.</p>
        </div>
        <Link href="/dashboard/shipments" className="text-xs font-semibold text-ink underline underline-offset-4">Upload document</Link>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.45fr_.85fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold">Shipments in motion</h2>
              <p className="text-xs text-muted">Latest carrier event for each shipment</p>
            </div>
            <Link href="/dashboard/shipments" className="flex items-center gap-1 text-xs font-medium text-primary">
              All shipments <ArrowRight size={13} />
            </Link>
          </div>
          <div className="divide-y divide-line">
            {shipments.slice(0, 5).map((shipment) => (
              <div key={shipment.id} className="grid gap-3 px-5 py-3 sm:grid-cols-[1.3fr_1fr_110px] sm:items-center">
                <div>
                  <p className="font-mono text-[13px]">{shipment.tracking}</p>
                  <p className="mt-0.5 text-xs text-muted">HKG → {shipment.destination} · {shipment.carrier} {shipment.service}</p>
                </div>
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <Badge>{shipment.status}</Badge>
                    <span className="font-mono text-[11px] text-muted">{shipment.progress}%</span>
                  </div>
                  <div className="h-1 bg-stone-200">
                    <div className={`h-full ${shipment.status === "Exception" ? "bg-danger" : "bg-primary"}`} style={{ width: `${shipment.progress}%` }} />
                  </div>
                </div>
                <div className="sm:text-right">
                  <p className="font-mono text-[10px] uppercase text-muted">ETA</p>
                  <p className={`font-mono text-[13px] ${shipment.status === "Exception" ? "text-danger" : ""}`}>{shipment.eta}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-semibold">October invoice</h2>
            <p className="text-xs text-muted">Running total. Issued on 31 October, due in 14 days.</p>
          </div>
          <div className="divide-y divide-line">
            {invoiceLines.map((line) => (
              <div key={line.label} className="flex items-baseline justify-between gap-4 px-5 py-2.5 text-[13px]">
                <span className="text-muted">{line.label}</span>
                <span className="font-mono tabular-nums">{money(line.amount)}</span>
              </div>
            ))}
            <div className="flex items-baseline justify-between px-5 py-3 text-[13px] font-semibold">
              <span>Total to date</span>
              <span className="double-rule font-mono tabular-nums">{money(total)}</span>
            </div>
          </div>
          <p className="border-t border-line px-5 py-2.5 text-xs text-muted">Prices follow your rate card. Weight adjustments show here before they are billed.</p>
        </Card>
      </div>
    </div>
  );
}
