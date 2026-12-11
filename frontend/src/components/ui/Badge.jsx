import { Link } from "react-router-dom";
import { cx } from "../../utils/cx";

export function Badge({ children, tone = "neutral", className = "" }) {
  const tones = {
    neutral: "border-line bg-surface2 text-muted",
    brand: "border-brandborder bg-brandsoft text-brand",
    success: "border-line bg-successsoft text-success",
    warning: "border-line bg-warningsoft text-warning",
    danger: "border-line bg-dangersoft text-danger",
  };
  return (
    <span className={cx("inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[0.7rem] font-bold", tones[tone], className)}>
      {children}
    </span>
  );
}

export function Tag({ tag, to, active = false, onClick, className = "" }) {
  const label = String(tag || "").replace(/^#/, "");
  const classes = cx("tag", (active || to) && "tag-link", className);
  if (to) {
    return <Link to={to} className={classes}>#{label}</Link>;
  }
  if (onClick) {
    return <button type="button" onClick={onClick} className={cx(classes, "chip")}>#{label}</button>;
  }
  return <span className={classes}>#{label}</span>;
}

export default Badge;
