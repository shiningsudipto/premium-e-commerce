// Mirrors the API's hasPermission(): the Owner holds every staff permission through "*".
// UI gating only; the API checks every request itself.
export const ALL = "*";

export function can(granted: readonly string[] | undefined, required: string | readonly string[]): boolean {
  if (!granted) return false;
  const needed = typeof required === "string" ? [required] : required;
  // platform.manage is exclusive to Super Admin; "*" grants all store permissions but not platform.manage
  if (needed.every((p) => p === "platform.manage")) return granted.includes("platform.manage");
  if (granted.includes(ALL)) return true;
  // a list means any one of them
  return needed.some((p) => granted.includes(p));
}
