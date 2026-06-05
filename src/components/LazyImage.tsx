import { useState, useCallback } from "react";
import { cn } from "@/lib/utils";

interface LazyImageProps {
  src: string;
  alt: string;
  width?: number;
  height?: number;
  className?: string;
  imgClassName?: string;
  sizes?: string;
  priority?: boolean;
  skeletonClassName?: string;
}

export function LazyImage({
  src,
  alt,
  width,
  height,
  className,
  imgClassName,
  sizes,
  priority = false,
  skeletonClassName,
}: LazyImageProps) {
  const [loaded, setLoaded] = useState(false);

  const handleLoad = useCallback(() => {
    setLoaded(true);
  }, []);

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {!loaded && (
        <div
          className={cn(
            "absolute inset-0 z-10 animate-pulse rounded-md bg-primary/10",
            skeletonClassName
          )}
        />
      )}
      <img
        src={src}
        alt={alt}
        width={width}
        height={height}
        loading={priority ? "eager" : "lazy"}
        decoding={priority ? "sync" : "async"}
        sizes={sizes}
        onLoad={handleLoad}
        className={cn(
          "h-full w-full object-cover transition-opacity duration-500",
          loaded ? "opacity-100" : "opacity-0",
          imgClassName
        )}
      />
    </div>
  );
}
