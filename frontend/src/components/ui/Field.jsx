import { forwardRef } from "react";
import { cx } from "../../utils/cx";

export function Field({ label, hint, error, htmlFor, className = "", children }) {
  return (
    <div className={cx("field", className)}>
      {label && (
        <label htmlFor={htmlFor} className="field-label">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <span className="field-error" role="alert">{error}</span>
      ) : hint ? (
        <span className="field-hint">{hint}</span>
      ) : null}
    </div>
  );
}

export const Input = forwardRef(function Input({ className = "", ...props }, ref) {
  return <input ref={ref} className={cx("input", className)} {...props} />;
});

export const Textarea = forwardRef(function Textarea({ className = "", ...props }, ref) {
  return <textarea ref={ref} className={cx("textarea", className)} {...props} />;
});

export const Select = forwardRef(function Select({ className = "", children, ...props }, ref) {
  return (
    <select ref={ref} className={cx("select", className)} {...props}>
      {children}
    </select>
  );
});
