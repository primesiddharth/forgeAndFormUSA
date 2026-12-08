"use client";

import Image from "next/image";
import { useState } from "react";

import type { CSSProperties } from "react";

function addCloudinaryDefaults(url: URL): string {
  const segments = url.pathname.split("/");
  const uploadIndex = segments.findIndex((segment, index) => segment === "upload" && segments[index - 1] === "image");
  if (uploadIndex === -1) return url.href;

  const transformPattern = /^(?:f|q|w|h|c|g|ar|dpr|e|fl|a|bo|br|cs|d|l|o|t|u|x|y|z)_[^/]+(?:,.*)?$/i;
  const followingSegments = segments.slice(uploadIndex + 1, uploadIndex + 3);
  if (!followingSegments.some((segment) => transformPattern.test(segment))) {
    segments.splice(uploadIndex + 1, 0, "f_auto,q_auto");
    url.pathname = segments.join("/");
  }
  return url.href;
}

type Props = {
  src: string | null | undefined;
  alt: string;
  className?: string;
  priority?: boolean;
  sizes?: string;
  objectPosition?: CSSProperties["objectPosition"];
};

export function ContentImage({
  src,
  alt,
  className = "cover-image",
  priority = false,
  sizes = "100vw",
  objectPosition = "center",
}: Props) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) return null;

  if (src.startsWith("/") && !src.startsWith("//")) {
    let localSrc = src;
    try {
      localSrc = decodeURIComponent(src);
    } catch {
      return null;
    }
    return <Image
      src={localSrc}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      className={className}
      style={{ objectPosition }}
      onError={() => setFailed(true)}
    />;
  }

  let url: URL;
  try {
    url = new URL(src);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  const imageSrc = url.hostname === "res.cloudinary.com" ? addCloudinaryDefaults(url) : url.href;

  return (
    <Image
      src={imageSrc}
      alt={alt}
      fill
      priority={priority}
      sizes={sizes}
      unoptimized
      className={className}
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover", objectPosition }}
      onError={() => setFailed(true)}
    />
  );
}
