import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes } from "react";

const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md";
};

export function Button({
  className,
  variant = "primary",
  size = "md",
  ...props
}: ButtonProps) {
  const variants = {
    primary: "bg-primary text-on-primary hover:bg-primary-strong",
    secondary: "border border-line bg-surface text-ink hover:border-stone-400",
    ghost: "text-muted hover:bg-stone-100 hover:text-ink",
    danger: "bg-danger text-white hover:opacity-90",
  };

  return (
    <button
      className={cx(
        "inline-flex cursor-pointer items-center justify-center gap-2 rounded-md font-semibold transition disabled:cursor-not-allowed disabled:opacity-45",
        size === "sm" ? "h-8 px-3 text-[11px]" : "h-10 px-4 text-sm",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function Card({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <section className={cx("panel", className)}>{children}</section>;
}

const badgeStyles: Record<string, string> = {
  "In transit": "border-stone-300 text-ink",
  Delivered: "border-success/30 text-success",
  Active: "border-success/30 text-success",
  Approved: "border-success/30 text-success",
  Exception: "border-danger/30 text-danger",
  Rejected: "border-danger/30 text-danger",
  Suspended: "border-danger/30 text-danger",
  "Pending approval": "border-warning/30 text-warning",
  Pending: "border-warning/30 text-warning",
  Review: "border-warning/30 text-warning",
  Draft: "border-stone-300 text-muted",
};

export function Badge({ children }: { children: ReactNode }) {
  const label = String(children);
  return (
    <span className={cx("inline-flex rounded-sm border bg-surface px-2 py-0.5 font-mono text-[10.5px] font-medium", badgeStyles[label] ?? "border-stone-300 text-ink")}>
      {children}
    </span>
  );
}

export function Delta({ value, format = (n: number) => n.toLocaleString("en-HK") }: { value: number; format?: (n: number) => string }) {
  const up = value >= 0;
  return (
    <span className="inline-flex items-center gap-1 font-mono font-medium tabular-nums text-ink">
      {up ? "+" : "−"}{format(Math.abs(value))}
      <span aria-hidden className="text-[0.75em]">{up ? "▲" : "▼"}</span>
      <span className="sr-only">{up ? "gain" : "loss"}</span>
    </span>
  );
}

export function Field({
  label,
  hint,
  className,
  ...props
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-ink">
      {label}
      <input
        className={cx("h-10 rounded-md border border-line bg-surface px-3 text-sm font-normal text-ink placeholder:text-stone-400 focus:border-primary focus:ring-2 focus:ring-primary-soft", className)}
        {...props}
      />
      {hint && <span className="text-xs font-normal text-muted">{hint}</span>}
    </label>
  );
}

export function SelectField({
  label,
  children,
  className,
  ...props
}: SelectHTMLAttributes<HTMLSelectElement> & {
  label: string;
  children: ReactNode;
}) {
  return (
    <label className="grid gap-1.5 text-sm font-medium text-ink">
      {label}
      <select
        className={cx("h-10 rounded-md border border-line bg-surface px-3 text-sm font-normal text-ink focus:border-primary focus:ring-2 focus:ring-primary-soft", className)}
        {...props}
      >
        {children}
      </select>
    </label>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="mb-1.5 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-muted">{eyebrow}</p>
        <h1 className="text-2xl font-semibold tracking-[-0.02em] text-ink">{title}</h1>
        <p className="mt-1 max-w-2xl text-[13px] leading-5 text-muted">{description}</p>
      </div>
      {action}
    </header>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon,
  accent = false,
}: {
  label: string;
  value: string;
  detail: ReactNode;
  icon: ReactNode;
  accent?: boolean;
}) {
  return (
    <Card className={cx("relative overflow-hidden p-4", accent && "border-primary/40")}>
      <div className="flex items-start justify-between">
        <div>
          <p className="font-mono text-[10.5px] font-medium uppercase tracking-[0.1em] text-muted">{label}</p>
          <p className="mt-2 font-mono text-xl font-semibold tabular-nums tracking-tight text-ink">{value}</p>
          <p className="mt-1 text-xs text-muted">{detail}</p>
        </div>
        <div className={cx("grid size-8 place-items-center rounded-md", accent ? "bg-primary text-on-primary" : "bg-stone-100 text-ink")}>
          {icon}
        </div>
      </div>
    </Card>
  );
}
