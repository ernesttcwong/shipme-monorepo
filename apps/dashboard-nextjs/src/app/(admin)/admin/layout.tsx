import { DashboardShell } from "@/components/dashboard-shell";
import { demoProfiles } from "@/lib/demo-data";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ShipMe Operations" };

export default function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell mode="admin" profile={demoProfiles.admin}>
      {children}
    </DashboardShell>
  );
}
