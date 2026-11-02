import { DashboardShell } from "@/components/dashboard-shell";
import { demoProfiles } from "@/lib/demo-data";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "ShipMe" };

export default function UserDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <DashboardShell mode="user" profile={demoProfiles.user}>
      {children}
    </DashboardShell>
  );
}
