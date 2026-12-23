"use client";

import Image from "next/image";

import { cn } from "@/lib/utils";

// A dish photo. If it cannot load, the plain backing stays instead of a broken
// image. Give `alt` only where the dish name is not written beside it.
export function DishPhoto({
  src,
  size,
  alt = "",
  className,
}: {
  src: string;
  size: number;
  alt?: string;
  className?: string;
}) {
  return (
    <span className={cn("plate", className)} style={{ width: size, height: size }}>
      <Image
        src={src}
        alt={alt}
        fill
        // The dish cards go full width on a phone.
        sizes={size > 100 ? "(max-width: 560px) 90vw, 132px" : `${size}px`}
        onError={(e) => (e.currentTarget.style.display = "none")}
      />
    </span>
  );
}
