import { cx } from "../../utils/cx";

export default function Tabs({ items, value, onChange, className = "" }) {
  return (
    <div className={cx("tabs", className)} role="tablist" aria-label="Section filters">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.id === value;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(item.id)}
            className={cx("tab", active && "tab-active")}
          >
            <span className="inline-flex items-center gap-1.5">
              {Icon && <Icon size={14} />}
              {item.label}
            </span>
          </button>
        );
      })}
    </div>
  );
}
