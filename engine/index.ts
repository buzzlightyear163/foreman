import { makeApi, heliusRpc, dexPrice, jupPrice, firstPrice } from "./api.mjs";
const U = Deno.env.get("SUPABASE_URL")!, S = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, K = (Deno.env.get("HELIUS_API_KEY") || "").trim();
const helius = K ? heliusRpc(K.startsWith("http") ? K : "https://mainnet.helius-rpc.com/?api-key=" + K) : async () => { throw new Error("no key") };
const db = async (fn: string, args: unknown) => {
  const r = await fetch(`${U}/rest/v1/rpc/${fn}`, { method: "POST", headers: { apikey: S, authorization: "Bearer " + S, "content-type": "application/json" }, body: JSON.stringify(args || {}) });
  const t = await r.text(); if (!r.ok) throw new Error("db " + fn + " " + r.status + " " + t.slice(0, 200)); return t ? JSON.parse(t) : null;
};
const api = makeApi({ db, rpc: helius, price: firstPrice(dexPrice(), jupPrice()) });
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey, authorization, x-cron", "access-control-allow-methods": "POST, OPTIONS" };
Deno.serve(async (q: Request) => {
  if (q.method === "OPTIONS") return new Response(null, { headers: cors });
  if (q.method !== "POST" || +(q.headers.get("content-length") || 0) > 8192) return new Response("{}", { status: 405, headers: cors });
  let host = "foreman"; try { const h = new URL(q.headers.get("origin") || "").host; if (/^[a-z0-9.-]{3,60}$/.test(h)) host = h } catch { /* no origin */ }
  const body = await q.json().catch(() => ({}));
  const r = await api(new URL(q.url).pathname.split("/").pop() || "", body, host, q.headers.get("x-cron") || "");
  return new Response(JSON.stringify(r.body), { status: r.status, headers: { ...cors, "content-type": "application/json" } });
});
