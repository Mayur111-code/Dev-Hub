import { Link } from "react-router-dom";
import { cx } from "../../utils/cx";

export function LogoMark({ size = 34, className = "" }) {
  return (
    <span
      className={cx("inline-flex shrink-0 items-center justify-center", className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" width={size} height={size} xmlns="http://www.w3.org/2000/svg">
        <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--brand)" />
        <path
          d="M12.6 11.4 8 16l4.6 4.6M19.4 11.4 24 16l-4.6 4.6"
          fill="none"
          stroke="var(--brand-ink)"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="16" r="1.8" fill="var(--brand-ink)" />
      </svg>
    </span>
  );
}

export default function Logo({ compact = false, to = "/", className = "" }) {
  return (
    <Link to={to} className={cx("inline-flex items-center gap-2.5", className)} aria-label="DevHub home">
      <LogoMark size={compact ? 30 : 34} />
      {!compact && (
        <span className="text-[1.05rem] font-bold tracking-[-0.03em] text-ink">
          Dev<span className="text-brand">Hub</span>
        </span>
      )}
    </Link>
  );
}
