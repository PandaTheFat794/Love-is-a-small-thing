import viMessages from "@/messages/vi.json";

export type Locale = "vi";

const dictionaries = {
  vi: viMessages,
} as const;

type NestedKeyOf<T> = T extends object
  ? {
      [K in keyof T & string]: T[K] extends object
        ? `${K}.${NestedKeyOf<T[K]>}`
        : K;
    }[keyof T & string]
  : never;

export type MessageKey = NestedKeyOf<typeof viMessages>;

export function getDictionary(locale: Locale = "vi") {
  return dictionaries[locale];
}

export function t(
  key: MessageKey,
  params?: Record<string, string | number>,
  locale: Locale = "vi"
): string {
  const dict: unknown = dictionaries[locale];
  const segments = key.split(".");
  let current: unknown = dict;

  for (const segment of segments) {
    if (
      current &&
      typeof current === "object" &&
      segment in (current as Record<string, unknown>)
    ) {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return key;
    }
  }

  if (typeof current !== "string") {
    return key;
  }

  if (!params) {
    return current;
  }

  return Object.entries(params).reduce(
    (acc, [paramKey, value]) =>
      acc.replaceAll(`{${paramKey}}`, String(value)),
    current
  );
}
