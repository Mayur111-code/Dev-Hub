import { Link } from "react-router-dom";
import { cx } from "../../utils/cx";
import Spinner from "./Spinner";

const variants = {
  primary: "btn-primary",
  secondary: "btn-secondary",
  ghost: "btn-ghost",
  danger: "btn-danger",
};

const sizes = {
  sm: "btn-sm",
  md: "",
  lg: "btn-lg",
};

export function Button({
  variant = "secondary",
  size = "md",
  loading = false,
  disabled = false,
  className = "",
  type = "button",
  children,
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={cx("btn", variants[variant], sizes[size], className)}
      {...props}
    >
      {loading && <Spinner size={size === "sm" ? 13 : 16} label="Working" />}
      {children}
    </button>
  );
}

export function ButtonLink({
  to,
  variant = "secondary",
  size = "md",
  className = "",
  children,
  ...props
}) {
  return (
    <Link to={to} className={cx("btn", variants[variant], sizes[size], className)} {...props}>
      {children}
    </Link>
  );
}

export function IconButton({ label, className = "", children, ...props }) {
  return (
    <button type="button" aria-label={label} title={label} className={cx("icon-button", className)} {...props}>
      {children}
    </button>
  );
}

export default Button;
