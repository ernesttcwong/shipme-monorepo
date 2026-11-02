const cx = (...classes: Array<string | false | null | undefined>) =>
  classes.filter(Boolean).join(" ");

export function Zoi3Wordmark({
  className,
  tone = "light",
  rule = true,
}: {
  className?: string;
  tone?: "light" | "dark";
  rule?: boolean;
}) {
  return (
    <span
      aria-label="zoi3"
      className={cx(
        "inline-block font-serif font-medium leading-none tracking-[-0.035em]",
        rule && "double-rule pb-[0.12em]",
        className,
      )}
    >
      zoi
      <span className={cx("italic", tone === "dark" ? "text-brand-copper-on-dark" : "text-brand-copper")}>3</span>
    </span>
  );
}
