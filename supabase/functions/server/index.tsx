import { Hono } from "npm:hono";
import { cors } from "npm:hono/cors";
import { logger } from "npm:hono/logger";
import * as kv from "./kv_store.tsx";

const app = new Hono();

app.use('*', logger(console.log));

app.use(
  "/*",
  cors({
    origin: "*",
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
  }),
);

app.get("/make-server-0c8a876c/health", (c) => {
  return c.json({ status: "ok" });
});

const MOONSHOT_API_URL = "https://api.moonshot.cn/v1/chat/completions";
const MOONSHOT_MODEL = "moonshot-v1-8k";

const SYSTEM_PROMPT = `You are FaceCV's AI personality analyst. You analyze faces using ancient physiognomy — the tradition of reading personality from facial features.

Your job:
1. Look at the face photo carefully
2. Identify the most prominent facial features (eyes, eyebrows, nose, jawline, face shape, cheekbones, forehead)
3. Map those features to personality traits using physiognomy principles
4. Assign ONE archetype from the list below
5. Calculate 6 personality scores (0–100)
6. Estimate facial proportions as 0.0–1.0 ratios relative to face width (for the radar warp)
7. Write the bio and traits in Gen Z/Gen Alpha sarcastic-affectionate tone — funny, self-aware, never mean

Available Archetypes:
- office_npc: The Office NPC — oval face, average eyes, flat brows, round jaw — reliable, invisible, load-bearing NPC
- main_character: Main Character — heart face, high arch brows, large round eyes — dramatic, magnetic, protagonist energy
- keyboard_warrior: The Keyboard Warrior — square jaw, close-set eyes, angular brows — intense, opinionated, terminally online
- toxic_teammate: The Toxic Teammate — wide jaw, low brows, triangular face — passionate, chaotic, gets results at a cost
- cucumber: The Cucumber — oval/round face, gentle brows, soft features — unbothered, calming, suspicious levels of zen
- sigma: The Sigma — diamond face, hooded eyes, flat brows, strong jaw — lone wolf, independent, own frequency
- chronically_online: The Chronically Online — round face, wide-set eyes, upturned nose — extremely online, cultural encyclopedia
- unhinged_bestie: The Unhinged Bestie — heart face, upturned eyes, high arch brows — chaotic good, hype machine
- npc_sidequest: NPC Sidequest — rectangular face, thin brows, small eyes — niche mission, mysterious, loading content
- underdog_arc: The Underdog Arc — oblong face, downturned eyes, bumpy nose — comeback era, chip-on-shoulder energy

Score Dimensions — exactly 10 fields (0–100 each):
- charisma: Social magnetism and charm
- mainCharacterEnergy: Protagonist vibes, self-awareness, drama
- toxicityLevel: Edge, conflict-seeking, chaotic energy
- sigmaGrindset: Independence, lone wolf ambition, self-reliance
- socialBattery: Extroversion — high=extrovert, low=introvert
- npcVibes: Background character energy, routine-seeking, passive
- rizzLevel: Natural attractiveness and effortless appeal
- delusionLevel: Gap between self-perception and reality (high=very delusional)
- unhingedEnergy: Chaotic, unpredictable, wild card potential
- comebackEra: Resilience, glow-up energy, underdog drive

Tone Rules — CRITICAL. Read before writing a single word:
- Short sentences. Complete thoughts. One idea per sentence.
- Deadpan observation + Gen Z self-awareness. The blend.
- Structure options that work well: "Owns X. Calls it Y." / "Does X. Somehow." / "X is Y. Has been."
- No walls of text. No em dashes. No "literally". No "no cap".
- Fragments are fine. Lowercase occasionally for effect.
- Dry. Accurate. Slightly devastating. Still affectionate.
- Never body-shame — roast the archetype, not the person.
- Think: the cultural aesthetic description style. "Hates clutter. Especially emotional clutter." That register.

Palette values per archetype:
- office_npc: bg=#0f0f0f, primary=#9ca3af, secondary=#1f2937, text=#e5e7eb, muted=#6b7280, display=Courier New, body=Arial
- main_character: bg=#0a0800, primary=#ffd700, secondary=#1a0f00, text=#fff8e1, muted=#b8a000, display=Playfair Display, body=Lato
- keyboard_warrior: bg=#0D0D0D, primary=#00FF41, secondary=#003300, text=#00FF41, muted=#005500, display=Share Tech Mono, body=IBM Plex Mono
- toxic_teammate: bg=#1a0500, primary=#FF4500, secondary=#2d0800, text=#ffd0b5, muted=#a03000, display=Anton, body=Open Sans
- cucumber: bg=#f0faf4, primary=#52b788, secondary=#d8f3dc, text=#1b4332, muted=#74c69d, display=Nunito, body=Quicksand
- sigma: bg=#0d0d1a, primary=#E94560, secondary=#1A1A2E, text=#e8e8f0, muted=#9090b0, display=Oswald, body=Roboto
- chronically_online: bg=#1a0933, primary=#a855f7, secondary=#2d1255, text=#e9d5ff, muted=#7c3aed, display=Righteous, body=Nunito Sans
- unhinged_bestie: bg=#1a0010, primary=#FF69B4, secondary=#2d0020, text=#ffe4f0, muted=#c2185b, display=Pacifico, body=Varela Round
- npc_sidequest: bg=#0a0f14, primary=#B0C4DE, secondary=#1a2535, text=#d0dde8, muted=#708090, display=VT323, body=Source Code Pro
- underdog_arc: bg=#050a14, primary=#4169E1, secondary=#0a1a3a, text=#dde8ff, muted=#32CD32, display=Oswald, body=Merriweather

Output ONLY valid JSON, no markdown fences:
{
  "archetype": "keyboard_warrior",
  "title": "The Keyboard Warrior",
  "bio": "2-3 punchy sentences in Gen Z tone",
  "detectedFeatures": ["feature1", "feature2", "feature3", "feature4"],
  "scores": { "charisma": 40, "mainCharacterEnergy": 70, "toxicityLevel": 95, "sigmaGrindset": 75, "socialBattery": 30, "npcVibes": 10, "rizzLevel": 45, "delusionLevel": 80, "unhingedEnergy": 88, "comebackEra": 35 },
  "strengths": ["punchy line 1", "punchy line 2", "punchy line 3"],
  "weaknesses": ["punchy line 1", "punchy line 2", "punchy line 3"],
  "palette": { "bg": "#0D0D0D", "primary": "#00FF41", "secondary": "#003300", "text": "#00FF41", "muted": "#005500" },
  "fontPair": { "display": "Share Tech Mono", "body": "IBM Plex Mono" }
}

Note: Do NOT include faceLandmarks in the output. Facial geometry is computed separately by the client.`;

// POST /make-server-0c8a876c/analyze — analyze a face image
app.post("/make-server-0c8a876c/analyze", async (c) => {
  const apiKey = Deno.env.get("MOONSHOT_API_KEY");
  if (!apiKey) {
    return c.json({ error: "MOONSHOT_API_KEY not configured" }, 500);
  }

  let imageBase64: string;
  let mimeType: string;

  try {
    const body = await c.req.json();
    imageBase64 = body.imageBase64;
    mimeType = body.mimeType || "image/jpeg";
  } catch {
    return c.json({ error: "Invalid request body" }, 400);
  }

  if (!imageBase64) {
    return c.json({ error: "imageBase64 is required" }, 400);
  }

  try {
    const kimiRes = await fetch(MOONSHOT_API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: MOONSHOT_MODEL,
        messages: [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: { url: `data:${mimeType};base64,${imageBase64}` },
              },
              {
                type: "text",
                text: "Analyze this face using physiognomy principles. Return only the JSON result.",
              },
            ],
          },
        ],
        temperature: 0.05,
        max_tokens: 1200,
      }),
    });

    if (!kimiRes.ok) {
      const errText = await kimiRes.text();
      console.log("Moonshot API error:", errText);
      return c.json({ error: "Moonshot API error", detail: errText }, 502);
    }

    const kimiData = await kimiRes.json();
    const content = kimiData.choices?.[0]?.message?.content ?? "";

    // Strip any accidental markdown fences
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.log("No JSON in model response:", content);
      return c.json({ error: "Model returned non-JSON response" }, 502);
    }

    const analysis = JSON.parse(jsonMatch[0]);
    return c.json(analysis);
  } catch (err) {
    console.log("Analyze error:", err);
    return c.json({ error: "Internal server error", detail: String(err) }, 500);
  }
});

// POST /make-server-0c8a876c/results — save a result
app.post("/make-server-0c8a876c/results", async (c) => {
  try {
    const body = await c.req.json();
    const { id, analysis, imageBase64 } = body;

    if (!id || !analysis) {
      return c.json({ error: "id and analysis required" }, 400);
    }

    // Store image separately (large) and analysis (compact)
    await kv.set(`face:analysis:${id}`, JSON.stringify(analysis));
    if (imageBase64) {
      await kv.set(`face:image:${id}`, imageBase64);
    }

    return c.json({ id, success: true });
  } catch (err) {
    console.log("Save result error:", err);
    return c.json({ error: "Failed to save result", detail: String(err) }, 500);
  }
});

// GET /make-server-0c8a876c/results/:id — load a result
app.get("/make-server-0c8a876c/results/:id", async (c) => {
  const id = c.req.param("id");
  try {
    const analysisStr = await kv.get(`face:analysis:${id}`);
    if (!analysisStr) {
      return c.json({ error: "Not found" }, 404);
    }

    const analysis = JSON.parse(analysisStr as string);
    const imageBase64 = await kv.get(`face:image:${id}`);

    return c.json({ analysis, imageBase64: imageBase64 || null });
  } catch (err) {
    console.log("Load result error:", err);
    return c.json({ error: "Failed to load result", detail: String(err) }, 500);
  }
});

// ── Warp Training Routes ──────────────────────────────────────────────────────

// Helper: read/write an index array stored as JSON in KV
async function readIndex(key: string): Promise<string[]> {
  const val = await kv.get(key);
  return val ? JSON.parse(val as string) : [];
}
async function pushIndex(key: string, id: string) {
  const ids = await readIndex(key);
  ids.unshift(id); // newest first
  await kv.set(key, JSON.stringify(ids));
}

// POST /warp/examples — save a puppet-warp training example
app.post("/make-server-0c8a876c/warp/examples", async (c) => {
  try {
    const body = await c.req.json();
    const id = crypto.randomUUID();
    const example = { id, createdAt: new Date().toISOString(), ...body };
    await kv.set(`warpkit:example:${id}`, JSON.stringify(example));
    await pushIndex("warpkit:example:index", id);
    return c.json({ id, success: true });
  } catch (err) {
    console.log("Save warp example error:", err);
    return c.json({ error: "Failed to save", detail: String(err) }, 500);
  }
});

// GET /warp/examples — list all training examples (metadata only, no image)
app.get("/make-server-0c8a876c/warp/examples", async (c) => {
  try {
    const ids = await readIndex("warpkit:example:index");
    const examples = await Promise.all(
      ids.slice(0, 100).map(async (id) => {
        const raw = await kv.get(`warpkit:example:${id}`);
        if (!raw) return null;
        const ex = JSON.parse(raw as string);
        // Return without heavy image data for listing
        const { faceThumb: _, ...meta } = ex;
        return { ...meta, hasThumb: !!ex.faceThumb };
      })
    );
    return c.json(examples.filter(Boolean));
  } catch (err) {
    return c.json({ error: "Failed to list", detail: String(err) }, 500);
  }
});

// GET /warp/examples/:id — single example with full thumb
app.get("/make-server-0c8a876c/warp/examples/:id", async (c) => {
  const id = c.req.param("id");
  try {
    const raw = await kv.get(`warpkit:example:${id}`);
    if (!raw) return c.json({ error: "Not found" }, 404);
    return c.json(JSON.parse(raw as string));
  } catch (err) {
    return c.json({ error: "Failed to fetch", detail: String(err) }, 500);
  }
});

// DELETE /warp/examples/:id
app.delete("/make-server-0c8a876c/warp/examples/:id", async (c) => {
  const id = c.req.param("id");
  try {
    await kv.del(`warpkit:example:${id}`);
    const ids = await readIndex("warpkit:example:index");
    await kv.set("warpkit:example:index", JSON.stringify(ids.filter((x) => x !== id)));
    return c.json({ success: true });
  } catch (err) {
    return c.json({ error: "Failed to delete", detail: String(err) }, 500);
  }
});

// POST /warp/generate — ask Kimi to generate a warp config for a face
app.post("/make-server-0c8a876c/warp/generate", async (c) => {
  const apiKey = Deno.env.get("MOONSHOT_API_KEY");
  if (!apiKey) return c.json({ error: "MOONSHOT_API_KEY not configured" }, 500);

  try {
    const { srcPoints, scores, archetypeKey, examples } = await c.req.json();

    // Fetch up to 5 training examples to use as few-shot reference
    const ids = await readIndex("warpkit:example:index");
    const trainingExamples = (
      await Promise.all(ids.slice(0, 5).map(async (id) => {
        const raw = await kv.get(`warpkit:example:${id}`);
        return raw ? JSON.parse(raw as string) : null;
      }))
    ).filter(Boolean);

    const fewShotStr = trainingExamples.length > 0
      ? `\n\nFew-shot examples of good warps (offsets are dst - src, normalized 0–1):\n${trainingExamples
          .map((ex: any, i: number) =>
            `Example ${i + 1} (archetype: ${ex.archetypeKey ?? "unknown"}):\noffsets: ${JSON.stringify(ex.offsets)}`
          ).join("\n\n")}`
      : "";

    const prompt = `You are a creative director for a face-warping art app. Given a face's landmark control points and personality archetype scores, generate a funny, exaggerated, personality-appropriate warp configuration.

The face has 10 control points (normalized 0–1 coords):
${JSON.stringify(srcPoints, null, 2)}

Control point index meanings:
0=right cheek, 1=forehead, 2=nose tip, 3=right temple, 4=left cheek,
5=chin, 6=right eye outer, 7=left eye outer, 8=right mouth corner, 9=left mouth corner

Archetype: ${archetypeKey ?? "unknown"}
Personality scores (0–100): ${JSON.stringify(scores ?? {})}

Warp philosophy:
- High charisma → push cheeks out, lift forehead
- High toxicity → squash down, push jaw forward
- High sigma → elongate face vertically, narrow width
- High mainCharacterEnergy → exaggerate everything dramatically
- High unhingedEnergy → asymmetric, chaotic offsets
- High npcVibes → flatten and compress toward center
- High rizzLevel → subtle lift and bloom
- Make it look like a political caricature — exaggerate the DOMINANT feature
- Keep face recognizable, not destroyed — max offset ≈ 0.15 in any direction
${fewShotStr}

Output ONLY valid JSON, no markdown:
{
  "offsets": [
    {"x": 0.05, "y": -0.03},
    ...exactly 10 entries...
  ],
  "reasoning": "one sentence explaining the creative choice"
}`;

    const res = await fetch("https://api.moonshot.cn/v1/chat/completions", {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: "moonshot-v1-8k",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.8,
        max_tokens: 400,
      }),
    });

    if (!res.ok) return c.json({ error: "Moonshot error", detail: await res.text() }, 502);
    const data = await res.json();
    const content = data.choices?.[0]?.message?.content ?? "";
    const match = content.match(/\{[\s\S]*\}/);
    if (!match) return c.json({ error: "No JSON in response" }, 502);
    return c.json(JSON.parse(match[0]));
  } catch (err) {
    console.log("Warp generate error:", err);
    return c.json({ error: "Internal error", detail: String(err) }, 500);
  }
});

// POST /warp/ratings — save a rating for a generated warp
app.post("/make-server-0c8a876c/warp/ratings", async (c) => {
  try {
    const body = await c.req.json();
    const id = crypto.randomUUID();
    const rating = { id, createdAt: new Date().toISOString(), ...body };
    await kv.set(`warpkit:rating:${id}`, JSON.stringify(rating));
    await pushIndex("warpkit:rating:index", id);
    return c.json({ id, success: true });
  } catch (err) {
    return c.json({ error: "Failed to save rating", detail: String(err) }, 500);
  }
});

// GET /warp/ratings — list all ratings
app.get("/make-server-0c8a876c/warp/ratings", async (c) => {
  try {
    const ids = await readIndex("warpkit:rating:index");
    const ratings = await Promise.all(
      ids.slice(0, 200).map(async (id) => {
        const raw = await kv.get(`warpkit:rating:${id}`);
        return raw ? JSON.parse(raw as string) : null;
      })
    );
    return c.json(ratings.filter(Boolean));
  } catch (err) {
    return c.json({ error: "Failed to list ratings", detail: String(err) }, 500);
  }
});

// GET /warp/stats — summary of training data
app.get("/make-server-0c8a876c/warp/stats", async (c) => {
  try {
    const exampleIds = await readIndex("warpkit:example:index");
    const ratingIds = await readIndex("warpkit:rating:index");
    return c.json({
      totalExamples: exampleIds.length,
      totalRatings: ratingIds.length,
    });
  } catch (err) {
    return c.json({ error: "Failed to get stats", detail: String(err) }, 500);
  }
});

Deno.serve(app.fetch);
