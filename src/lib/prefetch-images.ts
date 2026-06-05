const prefetched = new Set<string>();

export function prefetchImage(src: string) {
  if (!src || prefetched.has(src)) return;
  prefetched.add(src);
  const img = new Image();
  img.src = src;
}

export function prefetchImages(srcs: string[]) {
  srcs.forEach(prefetchImage);
}
