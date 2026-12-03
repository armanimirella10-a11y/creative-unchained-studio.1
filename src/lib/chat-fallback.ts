/** Respect an explicit opt-out; new installations use the anonymous community reserve. */
export function communityKey(enabled: string | null, key: string | null) {
  return enabled === "0" ? "" : key?.trim() || "0000000000";
}
