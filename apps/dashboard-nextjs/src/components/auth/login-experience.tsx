"use client";

import { Zoi3Wordmark } from "@/components/brand/zoi3-wordmark";
import { demoTenant } from "@/lib/demo-data";
import { ArrowRight, Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function LoginExperience({ mode }: { mode: "customer" | "admin" }) {
  const router = useRouter();
  const admin = mode === "admin";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    if (!email.includes("@")) {
      setMessage("Enter a valid email address.");
      return;
    }
    if (password.length < 6) {
      setMessage("Password must contain at least 6 characters.");
      return;
    }
    router.push(admin ? "/admin" : "/dashboard");
  }

  const form = (
    <LoginForm
      admin={admin}
      email={email}
      password={password}
      showPassword={showPassword}
      message={message}
      onEmail={setEmail}
      onPassword={setPassword}
      onTogglePassword={() => setShowPassword((value) => !value)}
      onSubmit={submit}
      onForgot={() => setMessage(admin ? "Ask your workspace owner to reset your access." : "Password recovery is not connected in this preview.")}
    />
  );

  if (admin) {
    return (
      <main className="flex min-h-screen flex-col bg-canvas px-5 py-6 text-ink">
        <header className="mx-auto flex w-full max-w-5xl items-center justify-between">
          <TenantBrand href="/admin/login" label="Operations" />
          <span className="font-mono text-[10.5px] text-muted">{demoTenant.opsDomain}</span>
        </header>

        <div className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 py-10 lg:grid-cols-[1fr_400px]">
          <section className="hidden lg:block">
            <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Operator sign in</p>
            <h1 className="mt-4 max-w-md text-[34px] font-semibold leading-[1.15] tracking-[-0.025em]">
              Orders, rate cards and month-end billing for {demoTenant.name}.
            </h1>
            <div className="field-grid mt-10 max-w-md grid-cols-3 font-mono text-xs">
              <div><b className="block text-[9.5px] font-medium uppercase text-muted">Pending</b><span className="text-xl font-semibold">03</span></div>
              <div><b className="block text-[9.5px] font-medium uppercase text-muted">Today</b><span className="text-xl font-semibold">47</span></div>
              <div><b className="block text-[9.5px] font-medium uppercase text-muted">Margin MTD</b><span className="text-xl font-semibold">19.0%</span></div>
            </div>
          </section>

          <section className="rounded-md border border-line bg-surface p-7">
            <h2 className="text-lg font-semibold">Sign in to Operations</h2>
            <p className="mt-1 text-[13px] text-muted">Staff accounts only.</p>
            {form}
          </section>
        </div>

        <footer className="mx-auto flex w-full max-w-5xl items-baseline justify-between border-t border-line pt-4 text-[11px] text-muted">
          <span>© 2026 {demoTenant.name}</span>
          <span className="flex items-baseline gap-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.12em]">Console by</span>
            <Zoi3Wordmark className="text-[15px] text-ink" rule={false} />
          </span>
        </footer>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-surface text-ink lg:grid lg:grid-cols-[1fr_1fr]">
      <section className="hidden flex-col justify-between bg-primary p-12 text-on-primary lg:flex">
        <TenantBrand href="/login" label="Shipping" inverse />
        <div className="max-w-md">
          <h1 className="text-[40px] font-semibold leading-[1.1] tracking-[-0.03em]">Book, track and pay for every shipment in one place.</h1>
          <div className="mt-10 grid grid-cols-3 border border-on-primary/30 font-mono text-xs">
            {[
              ["AWB", "6000 2210 3871"],
              ["Route", "HKG → LAX"],
              ["Status", "Delivered"],
            ].map(([label, value], index) => (
              <div key={label} className={`p-3 ${index > 0 ? "border-l border-on-primary/30" : ""}`}>
                <b className="block text-[9.5px] font-medium uppercase opacity-70">{label}</b>
                {value}
              </div>
            ))}
          </div>
        </div>
        <p className="text-xs opacity-70">{demoTenant.name} · International shipping from Hong Kong</p>
      </section>

      <section className="flex min-h-screen items-center justify-center px-5 py-10 sm:px-10">
        <div className="w-full max-w-sm">
          <div className="mb-10 lg:hidden"><TenantBrand href="/login" label="Shipping" /></div>
          <h2 className="text-2xl font-semibold tracking-[-0.02em]">Sign in to {demoTenant.name}</h2>
          <p className="mt-1.5 text-[13px] text-muted">Your shipments, quotes and invoices.</p>
          {form}
          <p className="mt-8 text-center text-xs text-muted">
            Need help? <a className="font-semibold text-ink underline underline-offset-4" href={`mailto:${demoTenant.supportEmail}`}>{demoTenant.supportEmail}</a>
          </p>
        </div>
      </section>
    </main>
  );
}

function TenantBrand({ href, label, inverse = false }: { href: string; label: string; inverse?: boolean }) {
  return (
    <Link href={href} className="inline-flex items-center gap-2.5">
      <span className={`grid size-8 place-items-center rounded-md text-sm font-bold ${inverse ? "bg-on-primary text-primary" : "bg-primary text-on-primary"}`}>
        {demoTenant.name.slice(0, 1)}
      </span>
      <span>
        <span className="block text-[15px] font-semibold leading-tight">{demoTenant.name}</span>
        <span className={`block font-mono text-[9.5px] uppercase tracking-[0.14em] ${inverse ? "opacity-70" : "text-muted"}`}>{label}</span>
      </span>
    </Link>
  );
}

type LoginFormProps = {
  admin: boolean;
  email: string;
  password: string;
  showPassword: boolean;
  message: string;
  onEmail: (value: string) => void;
  onPassword: (value: string) => void;
  onTogglePassword: () => void;
  onSubmit: (event: React.FormEvent<HTMLFormElement>) => void;
  onForgot: () => void;
};

function LoginForm(props: LoginFormProps) {
  const input = "h-10 w-full rounded-md border border-line bg-surface px-3 text-sm text-ink placeholder:text-stone-400 focus:border-primary focus:ring-2 focus:ring-primary-soft";
  return (
    <form className="mt-7 space-y-4" onSubmit={props.onSubmit} noValidate>
      <label className="grid gap-1.5 text-xs font-medium">
        Email
        <input
          value={props.email}
          onChange={(event) => props.onEmail(event.target.value)}
          type="email"
          autoComplete="email"
          placeholder={props.admin ? `you@${demoTenant.supportEmail.split("@")[1]}` : "you@company.com"}
          className={input}
        />
      </label>
      <div className="grid gap-1.5 text-xs font-medium">
        <span className="flex justify-between">
          <label htmlFor="login-password">Password</label>
          <button type="button" onClick={props.onForgot} className="font-medium text-muted hover:text-ink">Forgot?</button>
        </span>
        <span className="relative">
          <input
            id="login-password"
            value={props.password}
            onChange={(event) => props.onPassword(event.target.value)}
            type={props.showPassword ? "text" : "password"}
            autoComplete="current-password"
            className={`${input} pr-10`}
          />
          <button type="button" onClick={props.onTogglePassword} className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-ink" aria-label={props.showPassword ? "Hide password" : "Show password"}>
            {props.showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </span>
      </div>
      {props.message && <p role="alert" className="rounded-md border border-warning/30 bg-warning/5 px-3 py-2 text-xs font-medium text-warning">{props.message}</p>}
      <button className="flex h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-semibold text-on-primary transition hover:bg-primary-strong">
        Sign in <ArrowRight size={15} />
      </button>
      <p className="text-center font-mono text-[10px] text-muted">Preview · any email and a 6-character password</p>
    </form>
  );
}
