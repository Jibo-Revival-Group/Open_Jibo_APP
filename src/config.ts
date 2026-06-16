function normalizeServerUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export const OPENJIBO_SERVER_URL = normalizeServerUrl(
  process.env.EXPO_PUBLIC_OPENJIBO_SERVER_URL ?? '',
);
