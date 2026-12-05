"use client";

import { useState } from "react";
import Link from "next/link";

// The official UBMA NOVA logo is served as-is. The fallback sources keep the
// app working if the file is later renamed or replaced without touching code.
const LOGO_SOURCES = [
  "/ubma-nova-logo.png",
  "/logo.png",
  "/logo.svg",
  "/logo.webp",
  "/logo.jpg",
  "/logo.jpeg",
];

const SIZE_STYLES = {
  sm: { mark: 34, width: 60 },
  md: { mark: 46, width: 82 },
  lg: { mark: 62, width: 110 },
};

export default function BrandLogo({
  href = "/",
  showText = true,
  size = "md",
  subtitle = "",
  light = false,
  className = "",
}) {
  const [sourceIndex, setSourceIndex] = useState(0);

  const dimensions = SIZE_STYLES[size] || SIZE_STYLES.md;
  const source =
    sourceIndex < LOGO_SOURCES.length
      ? LOGO_SOURCES[sourceIndex]
      : null;

  return (
    <Link
      href={href}
      aria-label="UBMA NOVA"
      className={`brand-logo ${light ? "brand-logo--light" : ""} ${className}`}
    >
      <span
        className="brand-logo-mark"
        style={{
          height: dimensions.mark,
          width: dimensions.width,
        }}
      >
        {source ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={source}
            alt="UBMA NOVA"
            onError={() => setSourceIndex((index) => index + 1)}
            className="brand-logo-image"
          />
        ) : (
          <span className="brand-logo-fallback">U</span>
        )}
      </span>

      {showText && (
        <span className="brand-logo-text">
          <strong>UBMA NOVA</strong>
          {subtitle && <small>{subtitle}</small>}
        </span>
      )}
    </Link>
  );
}
