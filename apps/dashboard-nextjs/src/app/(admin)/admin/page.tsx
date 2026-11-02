import { Badge, Card, Delta, PageHeader, StatCard } from "@/components/ui/ui-kit";
import { money, orders } from "@/lib/demo-data";
import { ArrowRight, ClipboardCheck, PackageCheck, ReceiptText, Scale } from "lucide-react";
import Link from "next/link";

const customerMargins = [
  { company: "Northstar Labs", shipments: 61, billed: 48200, cost: 39080 },
  { company: "Orchid Commerce", shipments: 74, billed: 52640, cost: 44110 },
  { company: "Aperture Retail", shipments: 38, billed: 31560, cost: 26150 },
  { company: "Juniper Works", shipments: 22, billed: 12880, cost: 13240 },
];

const adjustments = [
  { awb: "6000 2210 3871", customer: "Northstar Labs", declared: "12.5", billed: "14.0", amount: 186 },
  { awb: "6000 2209 1150", customer: "Aperture Retail", declared: "3.0", billed: "4.5", amount: 94 },
];

export default function AdminDashboardPage() {
  const billed = customerMargins.reduce((sum, row) => sum + row.billed, 0);
  const cost = customerMargins.reduce((sum, row) => sum + row.cost, 0);
  const margin = billed - cost;

  return (
    <div className="page-enter space-y-5">
      <PageHeader
        eyebrow="Friday, 30 October"
        title="Operations overview"
        description="What needs a decision today, and what October is earning."
        action={
          <Link href="/admin/orders" className="inline-flex h-9 items-center gap-2 rounded-md bg-primary px-4 text-[13px] font-semibold text-on-primary hover:bg-primary-strong">
            Review approvals <ArrowRight size={15} />
          </Link>
        }
      />

      <div className="stagger grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Pending approvals" value="03" detail="1 above HK$4,000" icon={<ClipboardCheck size={16} />} accent />
        <StatCard label="Orders today" value="47" detail="+8 vs. last Friday" icon={<PackageCheck size={16} />} />
        <StatCard label="Billed · October" value={money(billed)} detail="to 4 customers shown" icon={<ReceiptText size={16} />} />
        <StatCard label="Margin · October" value={`${((margin / billed) * 100).toFixed(1)}%`} detail={<Delta value={margin} format={money} />} icon={<Scale size={16} />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.15fr_.85fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold">Margin by customer</h2>
              <p className="text-xs text-muted">Carrier cost against what each customer is billed, October to date</p>
            </div>
          </div>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="text-left text-[10.5px] uppercase">
                <th className="px-5 py-2 font-medium">Customer</th>
                <th className="px-3 py-2 text-right font-medium">Shipments</th>
                <th className="px-3 py-2 text-right font-medium">Billed</th>
                <th className="px-3 py-2 text-right font-medium">Carrier cost</th>
                <th className="px-5 py-2 text-right font-medium">Margin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {customerMargins.map((row) => (
                <tr key={row.company}>
                  <td className="px-5 py-3 font-medium">{row.company}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">{row.shipments}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums">{money(row.billed)}</td>
                  <td className="px-3 py-3 text-right font-mono tabular-nums text-muted">{money(row.cost)}</td>
                  <td className="px-5 py-3 text-right"><Delta value={row.billed - row.cost} format={money} /></td>
                </tr>
              ))}
              <tr className="font-semibold">
                <td className="px-5 py-3">Total</td>
                <td className="px-3 py-3" />
                <td className="px-3 py-3 text-right font-mono tabular-nums"><span className="double-rule">{money(billed)}</span></td>
                <td className="px-3 py-3 text-right font-mono tabular-nums text-muted">{money(cost)}</td>
                <td className="px-5 py-3 text-right"><span className="double-rule"><Delta value={margin} format={money} /></span></td>
              </tr>
            </tbody>
          </table>
          <p className="border-t border-line px-5 py-2.5 text-xs text-muted">
            Juniper Works is below cost on Economy Select. <Link href="/admin/rate-cards" className="font-medium text-ink underline underline-offset-4">Check the rate card</Link>
          </p>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <div>
              <h2 className="text-sm font-semibold">Approval queue</h2>
              <p className="text-xs text-muted">Orders waiting for a decision</p>
            </div>
            <Link href="/admin/orders" className="flex items-center gap-1 text-xs font-medium text-primary">All orders <ArrowRight size={13} /></Link>
          </div>
          <div className="divide-y divide-line">
            {orders.filter((order) => order.status === "Pending").map((order) => (
              <div key={order.id} className="grid grid-cols-[1fr_auto] items-center gap-3 px-5 py-3">
                <div>
                  <p className="text-[13px] font-medium">{order.account}</p>
                  <p className="mt-0.5 font-mono text-[11px] text-muted">{order.id} · {order.route} · {order.parcels} pcs · {order.submitted}</p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-[13px] tabular-nums">{money(order.value)}</p>
                  {order.risk === "Review" && <div className="mt-1"><Badge>Review</Badge></div>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold">Weight adjustments to rebill</h2>
            <p className="text-xs text-muted">The carrier charged more than the declared weight. Pass these on before month-end billing closes.</p>
          </div>
        </div>
        <div className="divide-y divide-line">
          {adjustments.map((row) => (
            <div key={row.awb} className="grid gap-3 px-5 py-3 sm:grid-cols-[1.2fr_1fr_1fr_auto] sm:items-center">
              <div>
                <p className="font-mono text-[13px]">AWB {row.awb}</p>
                <p className="text-xs text-muted">{row.customer}</p>
              </div>
              <div className="field-grid grid-cols-2 font-mono text-xs">
                <div><b className="block text-[9.5px] font-medium uppercase text-muted">Declared</b>{row.declared} kg</div>
                <div><b className="block text-[9.5px] font-medium uppercase text-muted">Carrier</b>{row.billed} kg</div>
              </div>
              <p className="font-mono text-[13px] tabular-nums sm:text-right">{money(row.amount)}</p>
              <button className="h-8 rounded-md border border-line px-3 text-xs font-medium hover:border-stone-400">Add to invoice</button>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
