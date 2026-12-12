export function observeReveals(items: HTMLElement[], stagger: number): () => void;
export function responsiveSource(
  entry: { sources: { src: string; width: number }[] } | undefined,
  src: string,
  mapPath?: (value: string) => string,
): { srcSet: string | undefined; fallbackSrc: string };
