export function normalizeIndianMobile(value) {
  if (typeof value !== "string" || value.length > 22) return null;
  const clean = value.replace(/[\s()-]/g, "");
  const match = /^(?:\+91)?([6-9]\d{9})$/.exec(clean);
  return match?.[1] ?? null;
}
