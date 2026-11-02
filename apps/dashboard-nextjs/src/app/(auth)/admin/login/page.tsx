import { LoginExperience } from "@/components/auth/login-experience";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign in · ShipMe Operations",
  description: "Sign in to ShipMe Operations.",
};

export default function AdminLoginPage() {
  return <LoginExperience mode="admin" />;
}
