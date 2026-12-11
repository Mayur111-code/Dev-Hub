import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cx } from "../../utils/cx";
import { IconButton } from "./Button";

const sizes = {
  sm: "modal-sm",
  md: "modal-md",
  lg: "modal-lg",
  xl: "modal-xl",
};

export default function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
  className = "",
  bodyClassName = "",
  closeOnBackdrop = true,
}) {
  const titleId = useId();
  const descriptionId = useId();
  const modalRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    const previouslyFocused = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKeyDown = (event) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const frame = window.requestAnimationFrame(() => {
      const focusTarget =
        modalRef.current?.querySelector("[data-autofocus]") ||
        modalRef.current?.querySelector("input, textarea, select, button");
      focusTarget?.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  return createPortal(
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (closeOnBackdrop && event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={modalRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cx("modal", sizes[size], className)}
      >
        {(title || onClose) && (
          <header className="modal-header">
            <div className="min-w-0">
              {title && <h2 id={titleId} className="text-base font-bold text-ink">{title}</h2>}
              {description && <p id={descriptionId} className="mt-0.5 text-xs text-muted">{description}</p>}
            </div>
            <IconButton label="Close dialog" onClick={onClose} aria-label="Close dialog">
              <X size={18} />
            </IconButton>
          </header>
        )}

        <div className={cx("modal-body scrollbar-thin", bodyClassName)}>{children}</div>
        {footer && <footer className="modal-footer">{footer}</footer>}
      </div>
    </div>,
    document.body
  );
}
