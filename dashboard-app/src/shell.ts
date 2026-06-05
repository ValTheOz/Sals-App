// Standalone shim for Oz Mission Control's `shell` module.
// The SAS dashboard only uses shellExec to run `curl -s <url>` GETs → map to fetch().
export async function shellExec(command: string): Promise<string> {
  const m = command.match(/curl\s+(?:-s\s+)?"?([^"\s]+)"?/);
  if (!m) return "";
  try { return await (await fetch(m[1])).text(); } catch { return ""; }
}
export async function shRaw(): Promise<string> { return ""; }
export async function ensureTerminalServer(): Promise<void> {}
