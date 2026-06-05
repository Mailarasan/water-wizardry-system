import { useEffect, useRef, type ReactNode } from "react";

interface Props {
  children: ReactNode;
  srcs: string[];
  rootMargin?: string;
}

export function PrefetchOnViewport({ children, srcs, rootMargin = "300px" }: Props) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            requestIdleCallback?.(() => {
              srcs.forEach((src) => {
                if (!src) return;
                const img = new Image();
                img.src = src;
              });
            });
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin, threshold: 0 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [srcs, rootMargin]);

  return <div ref={ref}>{children}</div>;
}
