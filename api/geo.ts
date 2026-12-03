// HORDENOVA — country and region of a visitor, for the admin panel's map.
// Vercel adds these headers to every request (from the visitor's IP); this
// function only reads them back. The IP itself is never returned or stored.
export const config = { runtime: "edge" };

export default function handler(req: Request): Response {
  const h = req.headers;
  const decode = (v: string | null) => {
    try {
      return v ? decodeURIComponent(v) : null;
    } catch {
      return v;
    }
  };
  return new Response(JSON.stringify({ country: h.get("x-vercel-ip-country"), region: decode(h.get("x-vercel-ip-country-region")) }), {
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}
