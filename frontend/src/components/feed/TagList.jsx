import { memo } from "react";
import { Tag } from "../ui/Badge";

function TagList({ tags = [], basePath, activeTag, onSelect, limit = 6, className = "" }) {
  const visible = tags.slice(0, limit);
  if (!visible.length) return null;

  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {visible.map((tag) => (
        <Tag
          key={tag}
          tag={tag}
          active={activeTag === tag}
          to={basePath && !onSelect ? `${basePath}?tag=${encodeURIComponent(tag)}` : undefined}
          onClick={onSelect ? () => onSelect(tag) : undefined}
        />
      ))}
      {tags.length > limit && <span className="tag">+{tags.length - limit}</span>}
    </div>
  );
}

export default memo(TagList);
