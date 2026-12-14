function required(name: string, v?: string): string {
  const value = v ?? process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export type FromString<T> = (value: string) => T;

function requiredParseArray<T>(
  name: string,
  parse: FromString<T>,
  defaultValue?: T[],
): T[] {
  const raw = process.env[name]; // or your source lookup (e.g., query params, config)

  if (raw === undefined || raw.trim() === "") {
    if (defaultValue !== undefined) {
      return defaultValue;
    }
    throw new Error(`Missing required array parameter: ${name}`);
  }

  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean)
    .map(parse);
}

export const env = {
  DATABASE_URL: () => required("DATABASE_URL"),
  NEXT_PUBLIC_SUPABASE_URL: () =>
    required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL),
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: () =>
    required(
      "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
      process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    ),
  /** Demo store queried by the dashboard. */
  SHOPIFY_SHOP_DOMAIN: () => required("SHOPIFY_SHOP_DOMAIN"),
  SHOPIFY_APP_URL: () => required("SHOPIFY_APP_URL"),
  SHOPIFY_CLIENT_ID: () => required("SHOPIFY_CLIENT_ID"),
  SHOPIFY_CLIENT_SECRET: () => required("SHOPIFY_CLIENT_SECRET"),
  SHOPIFY_APP_SCOPES: () => requiredParseArray("SHOPIFY_APP_SCOPES", (s) => s),
  /** Every key that can still decrypt: "k2:<base64>,k1:<base64>". */
  ENCRYPTION_KEYS: () => required("ENCRYPTION_KEYS"),
  /** The key id new values are encrypted with; must be in ENCRYPTION_KEYS. */
  ENCRYPTION_ACTIVE_KEY_ID: () => required("ENCRYPTION_ACTIVE_KEY_ID"),
};
