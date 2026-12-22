// Point Survey: read a floor plan or room photos with Claude and return suggestions.
// Nothing is saved here. The app shows the suggestions and only writes what the user ticks.
// Access: a signed-in Point Survey user on the allow-list (checked by the ps_ai_take database
// function, which also caps use at 40 reads a day). The Anthropic key stays in the function's secrets.
import Anthropic from "npm:@anthropic-ai/sdk@1.20.0";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const ANON = Deno.env.get("SUPABASE_ANON_KEY")!;
const SERVICE = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
const MODEL = "claude-opus-5-5";
const MAX_IMAGES = 4;
const MAX_B64 = 2_800_000; // about 2 MB per image after base64

const ROOM_TYPES = ["hall", "living", "kitchen", "bathroom", "bedroom", "landing", "utility", "external", "other"];
const FLOORS = ["Ground", "First", "Second", "Basement", "External"];

// The website, and the iPhone app (its pages load from capacitor://localhost). Any other origin is answered as the website, so a browser blocks it.
const ORIGINS = ["https://lettfolio.github.io", "capacitor://localhost"];
const cors = {
  "Access-Control-Allow-Origin": ORIGINS[0], // set for each request at the bottom
  "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });

const nullable = (t: Record<string, unknown>) => ({ anyOf: [t, { type: "null" }] });

const PLAN_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["rooms", "notes"],
  properties: {
    rooms: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["name", "type", "floor", "length_m", "width_m", "area_m2", "note"],
        properties: {
          name: { type: "string" },
          type: { type: "string", enum: ROOM_TYPES },
          floor: { type: "string", enum: FLOORS },
          length_m: nullable({ type: "number" }),
          width_m: nullable({ type: "number" }),
          area_m2: nullable({ type: "number" }),
          note: { type: "string" },
        },
      },
    },
    notes: { type: "string" },
  },
};

function photoSchema(keys: string[]) {
  return {
    type: "object",
    additionalProperties: false,
    required: ["observations", "works"],
    properties: {
      observations: { type: "array", items: { type: "string" } },
      works: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["key", "reason", "qty", "priority"],
          properties: {
            key: { type: "string", enum: keys },
            reason: { type: "string" },
            qty: nullable({ type: "number" }),
            priority: { type: "string", enum: ["essential", "recommended", "optional"] },
          },
        },
      },
    },
  };
}

const PLAN_PROMPT = `You are reading a UK residential floor plan (estate agent plan or scan app export) for a buy-to-let surveyor.
List every room or space shown, one entry per room, in the order a visitor would walk through it, ground floor first.
- name: the label on the plan, tidied (e.g. "Bedroom 1", "Reception room", "Kitchen/diner"). Include halls, landings, bathrooms, WCs, stores and the rear yard or garden if shown.
- type: the closest of the allowed types ("living" for reception/lounge/dining, "utility" for stores, WCs without a bath, cupboards).
- floor: Ground, First, Second, Basement, or External for yards and gardens.
- length_m and width_m: metres, from the dimensions printed on the plan. Plans often show "3.65m x 2.90m (12'0\\" x 9'6\\")": use the metric figures. If only feet and inches are printed, convert to metres (1 ft = 0.3048 m). Put the longer side as length. Use null if the plan gives no size for that room. Never invent a size from the drawing alone.
- area_m2: only when the plan prints an area for the room; otherwise null.
- note: anything that affects the size (e.g. "max measurements", "irregular, includes bay", "size not shown"), or "" if nothing.
notes: one or two short sentences on anything overall (total area printed, unreadable parts, floors missing). Use "" if nothing to add.`;

const clip = (v: unknown, n: number) => String(v ?? "").slice(0, n);

function photoPrompt(ctx: Record<string, unknown>, catalogue: { key: string; desc: string; unit: string }[]) {
  return `You are helping a UK buy-to-let landlord survey a property for refurbishment. The photo(s) show one room.
Room: ${clip(ctx.room, 100) || "unknown"} (type: ${clip(ctx.type, 100) || "unknown"}). Size: ${clip(ctx.size, 100) || "not measured"}.
Notes already written for this room: ${clip(ctx.notes, 2000) || "none"}.
Works already in the schedule for this room: ${clip(ctx.existing, 2000) || "none"}.

1. observations: short condition notes a surveyor would write, each under 12 words, only for things you can actually see (e.g. "Black mould on ceiling above window", "Artex ceiling, possible asbestos, test before sanding", "Single-glazed timber sash window", "Old fuse-wire consumer unit"). Skip anything already in the notes. Up to 8. Don't guess at what can't be seen.
2. works: items from this works list that the photos give a reason for. Use only these keys:
${catalogue.map((c) => `${c.key}: ${c.desc} (${c.unit})`).join("\n")}
Leave out anything already in the schedule. For each give a short reason tied to what's visible, a qty only for items counted "each" where you can count them (e.g. 2 radiators), otherwise null, and a priority: essential (safety, compliance, or needed to let), recommended (worth doing for rent or value), optional (nice to have). Up to 8. If the room looks in good order, return few or none.`;
}

// read the body up to max bytes; null if it is bigger (the rest is never buffered)
async function readCapped(req: Request, max: number): Promise<string | null> {
  const r = req.body?.getReader(); if (!r) return "";
  const parts: Uint8Array[] = []; let n = 0;
  for (;;) {
    const { done, value } = await r.read(); if (done) break;
    n += value.length; if (n > max) { await r.cancel(); return null; }
    parts.push(value);
  }
  const all = new Uint8Array(n); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; }
  return new TextDecoder().decode(all);
}

async function handle(req: Request): Promise<Response> {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Use POST" }, 405);

  const auth = req.headers.get("Authorization") || "";
  if (!auth.startsWith("Bearer ")) return json({ error: "Sign in to cloud sync first" }, 401);

  // check who is calling before reading up to 12 MB of body (a cheap token check)
  if (Number(req.headers.get("content-length") || 0) > 12_000_000) return json({ error: "Images too large" }, 413);
  const who = await fetch(`${SUPABASE_URL}/auth/v1/user`, { headers: { apikey: ANON, Authorization: auth } }).catch(() => null);
  if (!who) return json({ error: "Couldn't check your account" }, 502);
  if (!who.ok) { await who.body?.cancel(); return json({ error: "This account isn't allowed to use AI reading. Sign in again in Settings." }, 403); }
  await who.body?.cancel();
  let body: any;
  try {
    const raw = await readCapped(req, 12_000_000); // a chunked upload has no content-length: stop reading once it's too big
    if (raw === null) return json({ error: "Images too large" }, 413);
    body = JSON.parse(raw);
  } catch { return json({ error: "Bad request" }, 400); }
  const mode = body?.mode;
  const images: string[] = Array.isArray(body?.images) ? body.images : [];
  if (mode !== "plan" && mode !== "photo") return json({ error: "Bad mode" }, 400);
  if (!images.length || images.length > MAX_IMAGES) return json({ error: `Send 1 to ${MAX_IMAGES} images` }, 400);
  if (images.some((s) => typeof s !== "string" || s.length > MAX_B64 || !s.startsWith("/9j/") || !/^[A-Za-z0-9+/=]+$/.test(s))) {
    return json({ error: "Images must be JPEG, base64, under 2 MB" }, 400);
  }

  let catalogue: { key: string; desc: string; unit: string }[] = [];
  if (mode === "photo") {
    catalogue = (Array.isArray(body.catalogue) ? body.catalogue : [])
      .filter((c: any) => c && /^[a-z0-9_]{1,20}$/.test(c.key) && typeof c.desc === "string")
      .slice(0, 80)
      .map((c: any) => ({ key: c.key, desc: String(c.desc).slice(0, 80), unit: String(c.unit || "").slice(0, 10) }));
    if (!catalogue.length) return json({ error: "No works list sent" }, 400);
  }

  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return json({ error: "AI reading isn't set up yet: the Anthropic API key is missing on the server." }, 503);
  const client = new Anthropic({ apiKey: key, timeout: 110_000, maxRetries: 0 }); // finish inside the function's time limit; a slow read tried again would be billed twice

  // A read that fails on the AI side gives its place in the daily cap back (up to 20 a day). Only this function can do that
  // (service role), and only for the log row ps_ai_take created for this request.
  let refunded = false, logId = 0;
  const refund = async () => {
    if (refunded || !SERVICE || !logId) return; refunded = true;
    try {
      // the row is kept and marked, so ps_ai_take can limit free refunds to 20 a day
      const h = { apikey: SERVICE, Authorization: `Bearer ${SERVICE}`, "Content-Type": "application/json", Prefer: "return=minimal" };
      await fetch(`${SUPABASE_URL}/rest/v1/ps_ai_log?id=eq.${logId}`, { method: "PATCH", headers: h, body: JSON.stringify({ refunded: true }) });
    } catch (e) { console.error("refund", e); }
  };

  // Allow-list check, daily cap and log, all as the signed-in user.
  const take = await fetch(`${SUPABASE_URL}/rest/v1/rpc/ps_ai_take`, {
    method: "POST",
    headers: { apikey: ANON, Authorization: auth, "Content-Type": "application/json" },
    body: JSON.stringify({ p_mode: mode, p_images: images.length }),
  });
  if (!take.ok) {
    const t = await take.text();
    if (/daily limit/.test(t)) return json({ error: "Daily limit of 40 reads reached. Try again tomorrow." }, 429);
    if (take.status === 401 || /JWT|not allowed/i.test(t)) return json({ error: "This account isn't allowed to use AI reading. Sign in again in Settings." }, 403);
    console.error("ps_ai_take", take.status, t.slice(0, 300));
    return json({ error: "Couldn't check your account" }, 502);
  }
  logId = Number(await take.json().catch(() => 0)) || 0;


  const ctx = typeof body.context === "object" && body.context ? body.context : {};
  const prompt = mode === "plan" ? PLAN_PROMPT : photoPrompt(ctx, catalogue);
  const schema = mode === "plan" ? PLAN_SCHEMA : photoSchema(catalogue.map((c) => c.key));

  try {
    const response: any = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 6000, // a 40-room plan fits in about 4-6k; a smaller ceiling caps the cost of one read
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: { type: "json_schema", schema } },
      messages: [{
        role: "user",
        content: [
          ...images.map((data) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } })),
          { type: "text", text: prompt },
        ],
      }],
    } as any);
    const fail = async (msg: string, status: number) => { await refund(); return json({ error: msg }, status); };
    if (response.stop_reason === "refusal") return await fail("The AI declined to read this image.", 422);
    // an over-long answer is billed in full, so it is not refunded: it still counts towards the daily cap
    if (response.stop_reason === "max_tokens") return json({ error: "The answer was too long. Try fewer photos." }, 422);
    const text = (response.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join("");
    let result: unknown;
    try { result = JSON.parse(text); } catch { return await fail("The AI's answer couldn't be read. Try again.", 502); }
    const r: any = result;
    if (mode === "plan") {
      if (!r || !Array.isArray(r.rooms)) return await fail("The AI's answer couldn't be read. Try again.", 502);
      r.rooms = r.rooms.slice(0, 40); r.notes = clip(r.notes, 300);
    } else {
      if (!r || !Array.isArray(r.observations) || !Array.isArray(r.works)) return await fail("The AI's answer couldn't be read. Try again.", 502);
      r.observations = r.observations.slice(0, 8).map((o: unknown) => clip(o, 120)); r.works = r.works.slice(0, 8);
    }
    return json({ result, usage: { input: response.usage?.input_tokens, output: response.usage?.output_tokens } });
  } catch (e) {
    await refund();
    if (e instanceof Anthropic.RateLimitError) return json({ error: "The AI service is busy. Try again in a minute." }, 429);
    if (e instanceof Anthropic.AuthenticationError) return json({ error: "The server's Anthropic API key was rejected." }, 503);
    if (e instanceof Anthropic.APIError) { console.error("anthropic", e.status, e.message); return json({ error: `AI service error (${e.status ?? "?"})` }, 502); }
    console.error(e);
    return json({ error: "AI service unreachable" }, 502);
  }
}

Deno.serve(async (req) => {
  const res = await handle(req), origin = req.headers.get("Origin") || "";
  if (ORIGINS.includes(origin)) res.headers.set("Access-Control-Allow-Origin", origin);
  return res;
});
