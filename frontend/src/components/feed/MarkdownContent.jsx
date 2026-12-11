import { memo } from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { Link } from "react-router-dom";
import { cx } from "../../utils/cx";
import { safeExternalUrl } from "../../utils/format";

const remarkPlugins = [remarkGfm];
const rehypePlugins = [[rehypeHighlight, { detect: true, ignoreMissing: true }]];

const safeLink = (href = "") => {
  const value = String(href || "").trim();
  if (/^https?:\/\//i.test(value) || /^mailto:/i.test(value)) return safeExternalUrl(value);
  if (value.startsWith("/") || value.startsWith("#")) return value;
  return "#";
};

const components = {
  a({ href, children, ...props }) {
    const safeHref = safeLink(href);
    if (safeHref.startsWith("/")) {
      return <Link to={safeHref} {...props}>{children}</Link>;
    }
    if (safeHref.startsWith("#")) {
      return <a href={safeHref} {...props}>{children}</a>;
    }
    return (
      <a href={safeHref} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
      </a>
    );
  },
  img({ src, alt, ...props }) {
    const safeSrc = safeExternalUrl(src);
    if (!safeSrc) return null;
    return <img src={safeSrc} alt={alt || ""} loading="lazy" decoding="async" {...props} />;
  },
};

function MarkdownContent({ content = "", compact = false, className = "" }) {
  return (
    <div className={cx("markdown", compact && "markdown-compact", className)}>
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        rehypePlugins={rehypePlugins}
        components={components}
      >
        {String(content || "")}
      </ReactMarkdown>
    </div>
  );
}

export default memo(MarkdownContent);
