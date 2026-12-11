import { cx } from "../../utils/cx";

export default function SectionCard({ title, action, children, className = "", bodyClassName = "" }) {
  return (
    <section className={cx("panel overflow-hidden", className)}>
      {(title || action) && (
        <header className="panel-header">
          <h2 className="section-heading">{title}</h2>
          {action}
        </header>
      )}
      <div className={cx("panel-body", bodyClassName)}>{children}</div>
    </section>
  );
}
