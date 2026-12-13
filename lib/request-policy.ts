/** Explicit release gate: real-care mode is not implemented or approved. */
export function sandboxEnabled(mode: string | undefined): boolean {
  return mode === undefined || mode === "sandbox";
}

export function mutationOriginAllowed(method: string, origin: string | null,
  fetchSite: string | null, host: string | null, configuredOrigin?: string): boolean {
  if (["GET", "HEAD", "OPTIONS"].includes(method.toUpperCase())) return true;
  if (fetchSite === "cross-site") return false;
  if (origin === null) return true; // Non-browser clients; authentication is still required.
  try {
    const candidate = new URL(origin);
    if (candidate.origin !== origin || !["http:", "https:"].includes(candidate.protocol)) return false;
    if (configuredOrigin) return candidate.origin === new URL(configuredOrigin).origin;
    return !!host && candidate.host === host;
  } catch { return false; }
}
