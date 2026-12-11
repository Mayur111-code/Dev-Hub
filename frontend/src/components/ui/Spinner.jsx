import { cx } from "../../utils/cx";

export default function Spinner({ size = 28, className = "", label = "Loading" }) {
  return (
    <span
      className={cx("spinner inline-block shrink-0", className)}
      style={{ width: size, height: size, borderWidth: Math.max(2, Math.round(size / 10)) }}
      role="status"
      aria-label={label}
    />
  );
}
