/** Generic Supabase REST client for dashboard data fetching */

export function createSupabaseClient(url: string, key: string) {
  const headers = { apikey: key, Authorization: `Bearer ${key}` };

  async function query<T = any>(table: string, params = ""): Promise<T[]> {
    const sep = params ? `?${params}` : "";
    const r = await fetch(`${url}/rest/v1/${table}${sep}`, {
      headers: { ...headers, Prefer: "return=representation" },
    });
    return r.ok ? r.json() : [];
  }

  async function count(table: string, filter = ""): Promise<number> {
    const sep = filter ? `&${filter}` : "";
    const r = await fetch(`${url}/rest/v1/${table}?select=id${sep}`, {
      headers: { ...headers, Prefer: "count=exact", Range: "0-0" },
    });
    const range = r.headers.get("content-range") || "";
    const m = range.match(/\/(\d+)/);
    return m ? parseInt(m[1]) : 0;
  }

  async function rpc(fn: string, body: any = {}): Promise<any> {
    const r = await fetch(`${url}/rest/v1/rpc/${fn}`, {
      method: "POST",
      headers: { ...headers, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    return r.ok ? r.json() : null;
  }

  return { query, count, rpc };
}

/** Fetch multiple tables in parallel from a queries map */
export async function fetchAll(
  url: string, key: string,
  queries: Record<string, string>
): Promise<Record<string, any[]>> {
  const client = createSupabaseClient(url, key);
  const entries = Object.entries(queries);
  const results = await Promise.all(
    entries.map(([, q]) => {
      // Format: "table?param=value" or just "table"
      const [table, params] = q.split("?", 2);
      return client.query(table, params || "");
    })
  );
  const data: Record<string, any[]> = {};
  entries.forEach(([key], i) => { data[key] = results[i]; });
  return data;
}
