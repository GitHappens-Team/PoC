const REDACTED = "[REDACTED]";

/**
 * A decrypted value that can't end up in logs by accident: printing, interpolating or
 * serializing it gives "[REDACTED]". Call `reveal()` only where the raw value is needed.
 */
export class Secret {
  readonly #value: string;

  constructor(value: string) {
    this.#value = value;
  }

  reveal(): string {
    return this.#value;
  }

  toString(): string {
    return REDACTED;
  }

  toJSON(): string {
    return REDACTED;
  }

  // console.log and util.inspect in Node
  [Symbol.for("nodejs.util.inspect.custom")](): string {
    return REDACTED;
  }
}
