/** Invariant violation inside the domain module (e.g. unknown project id). */
export class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DomainError";
  }
}
