export function reversePageOrder(pageCount: number): number[] {
  return Array.from({ length: pageCount }, (_, i) => pageCount - 1 - i);
}
