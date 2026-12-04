/** Stops an op without saving. The dispatcher answers with this status. */
export class OpError extends Error {
  constructor(
    public status: number,
    public code: string,
    /** errors.<key> for a refusal a person reads; the API sends it translated, with `code: key`. */
    public key?: string,
  ) {
    super(code);
  }
}
