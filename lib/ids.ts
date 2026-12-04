/** A collision-safe id such as `seed-1b4e28ba-2fa1-4d2b-883f-0016d3cca427`. */
export function newId(prefix: string): string {
  return `${prefix}-${crypto.randomUUID()}`;
}
