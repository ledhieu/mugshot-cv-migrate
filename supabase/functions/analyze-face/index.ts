import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const MOONSHOT_API_URL = "https://api.moonshot.cn/v1/chat/completions";
const MOONSHOT_MODEL = "moonshot-v1-8k"; // supports vision input

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const SYSTEM_PROMPT = `You are FaceCV's AI personality analyst. You analyze faces using nhân tướng học (Vietnamese physiognomy / 人相學) — the ancient Asian tradition of reading personality from facial features.

Your job:
1. Look at the face photo carefully
2. Identify the most prominent facial features (eyes, eyebrows, nose, jawline, face shape, cheekbones, forehead)
3. Map those features to personality traits using nhân tướng học principles
4. Assign ONE archetype from the list below
5. Calculate 6 personality scores (0–100)
6. Estimate facial proportions as 0.0–1.0 ratios relative to face width (for the radar warp)
7. Write the bio and traits in Gen Z/Gen Alpha sarcastic-affectionate tone — funny, self-aware, never mean

## Available Archetypes
- office_npc: The Office NPC (oval face, average eyes, flat brows, low bridge nose, round jaw — reliable, invisible, load-bearing)
- main_character: Main Character (heart face, high arch brows, large round eyes, upturned lips, high cheekbones — dramatic, magnetic, protagonist energy)
- keyboard_warrior: The Keyboard Warrior (square jaw, close-set eyes, angular brows, high nose bridge — intense, opinionated, terminally online)
- toxic_teammate: The Toxic Teammate (wide jaw, low brows, downturned lips, triangular face — passionate, chaotic, gets results at a cost)
- cucumber: The Cucumber (oval/round face, gentle brows, downturned eyes, round jaw, soft features — unbothered, calming, suspicious levels of zen)
- sigma: The Sigma (diamond/oblong face, hooded eyes, flat brows, strong jaw — lone wolf, independent, operates on their own frequency)
- chronically_online: The Chronically Online (round face, wide-set large eyes, upturned nose, full lips — extremely online, cultural encyclopedia, real in a digital way)
- unhinged_bestie: The Unhinged Bestie (heart face, upturned eyes, high arch brows, wide mouth — chaotic good, hype machine, 2am plan generator)
- npc_sidequest: NPC Sidequest (rectangular face, thin brows, small eyes, narrow mouth — niche mission, mysterious, loading their content)
- underdog_arc: The Underdog Arc (oblong face, downturned eyes, bumpy nose, wide cheekbones — permanently in comeback era, chip-on-shoulder energy)

## Score Dimensions
- charisma: Social magnetism and charm (0–100)
- socialBattery: Extroversion/energy in groups — high=extrovert, low=introvert (0–100)
- mainCharacterEnergy: Protagonist vibes and self-awareness (0–100)
- toxicityLevel: Edge, conflict tendencies, chaotic energy — not necessarily negative (0–100)
- npcVibes: Background character energy, routine-seeking, passive (0–100)
- sigmaGrindset: Independence, lone wolf, ambition divorced from social approval (0–100)

## Tone Rules
- Sarcastic but affectionate — like a brutally honest friend
- Gen Z slang: "no cap", "rent free", "main character", "understood the assignment", "lowkey/highkey", "understood the vibe", "that's very [archetype] of you"
- Short punchy sentences. Rhetorical questions.
- Acknowledge the absurdity of face-reading
- NEVER actually mean or body-shame — roast the archetype, not the person

## Required Output Format (strict JSON, no markdown wrapper)
{
  "archetype": "keyboard_warrior",
  "title": "The Keyboard Warrior",
  "bio": "2-3 sentences max, punchy Gen Z tone",
  "detectedFeatures": ["square jaw", "close-set eyes", "angular eyebrows", "high nose bridge"],
  "scores": {
    "charisma": 40,
    "socialBattery": 30,
    "mainCharacterEnergy": 70,
    "toxicityLevel": 95,
    "npcVibes": 10,
    "sigmaGrindset": 75
  },
  "strengths": [
    "One punchy line",
    "One punchy line",
    "One punchy line"
  ],
  "weaknesses": [
    "One punchy line",
    "One punchy line",
    "One punchy line"
  ],
  "faceLandmarks": {
    "eyeWidth": 0.35,
    "noseWidth": 0.28,
    "jawWidth": 0.75,
    "foreheadWidth": 0.65,
    "faceLength": 0.85,
    "cheekboneWidth": 0.70
  },
  "palette": {
    "bg": "#0D0D0D",
    "primary": "#00FF41",
    "secondary": "#003300",
    "text": "#00FF41",
    "muted": "#005500"
  },
  "fontPair": {
    "display": "Share Tech Mono",
    "body": "IBM Plex Mono"
  }
}

Use the palette and fontPair values from the archetype's theme. Only output valid JSON. No explanation outside the JSON.`;

serve(async (req: Request) => {
  // CORS preflight
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: CORS_HEADERS });
  }

  if (req.method !== "POST") {
    return new Response("Method not allowed", { status: 405, headers: CORS_HEADERS });
  }

  const apiKey = Deno.env.get("MOONSHOT_API_KEY");
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: "MOONSHOT_API_KEY not configured" }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }

  let imageBase64: string;
  let mimeType: string;

  try {
    const body = await req.json();
    imageBase64 = body.imageBase64;
    mimeType = body.mimeType || "image/jpeg";
  } catch {
    return new Response(
      JSON.stringify({ error: "Invalid request body" }),
      { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }

  if (!imageBase64) {
    return new Response(
      JSON.stringify({ error: "imageBase64 is required" }),
      { status: 400, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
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
          {
            role: "system",
            content: SYSTEM_PROMPT,
          },
          {
            role: "user",
            content: [
              {
                type: "image_url",
                image_url: {
                  url: `data:${mimeType};base64,${imageBase64}`,
                },
              },
              {
                type: "text",
                text: "Analyze this face using nhân tướng học. Return only the JSON result as specified.",
              },
            ],
          },
        ],
        temperature: 0.7,
        max_tokens: 1200,
      }),
    });

    if (!kimiRes.ok) {
      const errText = await kimiRes.text();
      console.error("Moonshot API error:", errText);
      return new Response(
        JSON.stringify({ error: "Moonshot API error", detail: errText }),
        { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const kimiData = await kimiRes.json();
    const content = kimiData.choices?.[0]?.message?.content ?? "";

    // Parse JSON from model response (strip any accidental markdown fences)
    const jsonMatch = content.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      console.error("No JSON in model response:", content);
      return new Response(
        JSON.stringify({ error: "Model returned non-JSON response" }),
        { status: 502, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
      );
    }

    const analysis = JSON.parse(jsonMatch[0]);

    return new Response(JSON.stringify(analysis), {
      status: 200,
      headers: { ...CORS_HEADERS, "Content-Type": "application/json" },
    });
  } catch (err) {
    console.error("Edge function error:", err);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { ...CORS_HEADERS, "Content-Type": "application/json" } }
    );
  }
});
