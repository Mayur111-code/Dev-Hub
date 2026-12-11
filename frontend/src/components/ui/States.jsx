import { AlertCircle, Inbox, RotateCcw } from "lucide-react";
import Button from "./Button";
import Spinner from "./Spinner";
import { cx } from "../../utils/cx";

export function LoadingState({ label = "Loading…", className = "" }) {
  return (
    <div className={cx("flex min-h-[220px] flex-col items-center justify-center gap-3 text-muted", className)} role="status">
      <Spinner />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
}

export function EmptyState({ icon: Icon = Inbox, title, description, action, className = "" }) {
  return (
    <div className={cx("empty-state", className)}>
      <span className="empty-state-icon"><Icon size={22} /></span>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      {description && <p className="max-w-sm text-sm text-muted">{description}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ title = "Something went wrong", description, onRetry, className = "" }) {
  return (
    <div className={cx("error-state", className)} role="alert">
      <span className="error-state-icon text-danger"><AlertCircle size={22} /></span>
      <h3 className="text-base font-bold text-ink">{title}</h3>
      <p className="max-w-sm text-sm text-muted">{description || "We couldn't load this content."}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry} className="mt-2">
          <RotateCcw size={15} /> Try again
        </Button>
      )}
    </div>
  );
}

export function SkeletonCard({ lines = 3, className = "" }) {
  return (
    <div className={cx("panel p-5", className)} aria-hidden="true">
      <div className="flex items-center gap-3">
        <div className="skeleton h-10 w-10 rounded-full" />
        <div className="flex-1 space-y-2">
          <div className="skeleton h-3 w-1/3" />
          <div className="skeleton h-2.5 w-1/4" />
        </div>
      </div>
      <div className="mt-5 space-y-2.5">
        {Array.from({ length: lines }).map((_, index) => (
          <div key={index} className={cx("skeleton h-3", index === lines - 1 ? "w-2/3" : "w-full")} />
        ))}
      </div>
    </div>
  );
}

export function SkeletonList({ count = 3 }) {
  return (
    <div className="space-y-4" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => <SkeletonCard key={index} />)}
    </div>
  );
}
