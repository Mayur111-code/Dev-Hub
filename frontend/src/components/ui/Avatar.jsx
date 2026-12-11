import { useState } from "react";
import { cx } from "../../utils/cx";
import { getInitials, safeExternalUrl } from "../../utils/format";

export default function Avatar({
  src,
  name = "",
  size = 40,
  square = false,
  className = "",
  alt,
}) {
  const safeSrc = safeExternalUrl(src);
  const [failedSrc, setFailedSrc] = useState("");
  const failed = Boolean(safeSrc && failedSrc === safeSrc);

  const shape = square ? "rounded-xl" : "rounded-full";
  const style = { width: size, height: size, fontSize: Math.max(10, Math.round(size * 0.34)) };

  if (!safeSrc || failed) {
    return (
      <span
        className={cx("avatar-fallback shrink-0 border border-line", shape, className)}
        style={style}
        role="img"
        aria-label={name || "Developer avatar"}
      >
        {getInitials(name)}
      </span>
    );
  }

  return (
    <img
      src={safeSrc}
      alt={alt ?? name ?? "Developer avatar"}
      width={size}
      height={size}
      loading="lazy"
      decoding="async"
      onError={() => setFailedSrc(safeSrc)}
      className={cx("shrink-0 border border-line object-cover", shape, className)}
      style={style}
    />
  );
}
