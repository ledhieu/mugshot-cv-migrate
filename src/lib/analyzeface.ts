import { FaceAnalysis, ArchetypeKey, ARCHETYPES } from "./archetypes";
import { projectId, publicAnonKey } from "/utils/supabase/info";

const SERVER_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-0c8a876c`;

export async function analyzeFace(imageBase64: string): Promise<FaceAnalysis> {
  const base64Data = imageBase64.includes(",") ? imageBase64.split(",")[1] : imageBase64;
  const mimeType = imageBase64.startsWith("data:image/png") ? "image/png" : "image/jpeg";

  try {
    const res = await fetch(`${SERVER_BASE}/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${publicAnonKey}`,
      },
      body: JSON.stringify({ imageBase64: base64Data, mimeType }),
    });

    if (!res.ok) {
      const err = await res.text();
      console.warn("Analysis server error, falling back to simulation:", err);
      return simulateAnalysis();
    }

    const data = await res.json();
    return data as FaceAnalysis;
  } catch (err) {
    console.warn("Analysis failed, using simulation:", err);
    return simulateAnalysis();
  }
}

function simulateAnalysis(): FaceAnalysis {
  const archetypes = Object.keys(ARCHETYPES) as ArchetypeKey[];
  const randomArchetype = archetypes[Math.floor(Math.random() * archetypes.length)];
  const theme = ARCHETYPES[randomArchetype];

  const r = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

  const bios: Record<ArchetypeKey, string> = {
    office_npc: "Built for purpose. Serves the function. The instructions were unclear and you assembled yourself anyway. You are a Billy bookshelf in a world of statement pieces. Load-bearing. Underrated. Nobody's first choice but somehow in every home.",
    main_character: "Every room. Your movie set. Every conversation. Your monologue. Not a problem — just a scene you haven't finished yet. The chaos is intentional. The colors coordinate.",
    keyboard_warrior: "You own this argument. You have receipts. You have screenshots. You have a folder. The internet was a mistake and you are its most committed employee. Still typing.",
    toxic_teammate: "You get results. Nobody asked how. The concrete is raw. The deadline was met. The debrief was a formality. Beautiful disasters happen because of you. Coincidence? Consistently not.",
    cucumber: "You have opinions. Probably. You seem fine. You are fine. Everything is fine. The calm is not an act. It is simply the default. We do not understand it. We respect it.",
    sigma: "Everything serves a purpose. You. The plan. The exit. If it doesn't contribute, it's gone. Including the small talk. Especially the small talk.",
    chronically_online: "The loading screen was formative. You never fully buffered. Running on dial-up emotional responses in a fiber-optic world. Peak was 2006. Everything since has been DLC. Still here. Still logged in.",
    unhinged_bestie: "More is more. More is correct. The plan is thirty tabs. The tabs are open. They are all related. The chaos is the system. You suggested the unhinged thing. It worked. Again.",
    npc_sidequest: "You have a function. It is specific. It is filed. The grid was consulted. You give quests. You do not complete them. That is someone else's journey. Yours is loading.",
    underdog_arc: "Technology was supposed to fix this. You still believe it might. The comeback is in progress. Has been since 2009. Progress is progress. The sky gradient remains hopeful.",
  };

  const strengths: Record<ArchetypeKey, string[]> = {
    office_npc: ["Reliable. Consistently. Without applause.", "Knows where everything is. Including the thing you lost.", "Zero drama. Negative drama. A drama sink."],
    main_character: ["Enters rooms. Rooms notice.", "Manifests things. Somehow.", "The content writes itself."],
    keyboard_warrior: ["Wins every argument. Eventually.", "Has a folder. Has receipts. Has timestamps.", "Passion that could power a small city."],
    toxic_teammate: ["Ships it. Doesn't matter how.", "Fearless communicator. Emphasis on fearless.", "Nothing gets done without them. Literally."],
    cucumber: ["Unmoved. By design.", "The emotional support. For everyone. Always.", "Sustainable. Unlike the rest of you."],
    sigma: ["Needs nothing from you.", "Moves efficiently. Silently. Correctly.", "The long game. Already three moves ahead."],
    chronically_online: ["Has seen this before. Before you.", "Trends detected. Filed. Archived.", "The reference library. Ask anything."],
    unhinged_bestie: ["Makes it legendary. Every time.", "Hype-to-effort ratio: undefeated.", "Will defend you. To anyone. Without warning."],
    npc_sidequest: ["Expert in something specific. Very specific.", "No drama. Structurally impossible.", "Operates at a frequency others haven't found yet."],
    underdog_arc: ["Setbacks converted. Immediately.", "Underestimated. Dangerously.", "Comeback energy. Renewable. Unlimited."],
  };

  const weaknesses: Record<ArchetypeKey, string[]> = {
    office_npc: ["Credit? Not the point. Still hurts.", "Invisible until something breaks.", "'Just say no.' Doesn't parse."],
    main_character: ["The extras are just scenery. Acknowledged.", "Being wrong. On camera. A crisis.", "Every problem is a plot point. Convenient."],
    keyboard_warrior: ["Still thinking about it. From 2019.", "'Calm down' does not compute.", "Never described as chill. Not once."],
    toxic_teammate: ["Three follow-up messages. Before you replied.", "Feedback received. Personally.", "Work-life balance. A myth. Moving on."],
    cucumber: ["Seems unbothered. Sometimes too unbothered.", "Conflict avoided past the useful point.", "Too calm. In situations that required the opposite."],
    sigma: ["Collaboration. A known weakness.", "Communicates on a need-to-know basis. Self-determined.", "Asking for help. Not in the playbook."],
    chronically_online: ["Touch grass. Reminder: ignored.", "Real-world cues. Still loading.", "Cannot consume media without internal commentary. Continuous."],
    unhinged_bestie: ["The plan exists somewhere. Probably.", "2am energy = 2pm energy. Not sustainable.", "Risk assessed. Incorrectly. Optimistically."],
    npc_sidequest: ["The mission. Unclear to others.", "Group chat concerned. Has been.", "The sidequest became the main quest. Somehow."],
    underdog_arc: ["The chip. Has its own chip.", "Help offered. Declined. Suspiciously.", "Every compliment. A setup. Probably."],
  };

  return {
    archetype: randomArchetype,
    title: theme.title,
    bio: bios[randomArchetype],
    detectedFeatures: ["prominent cheekbones", "defined jawline", "expressive eyes"],
    scores: {
      charisma: r(20, 90),
      mainCharacterEnergy: r(20, 95),
      toxicityLevel: r(15, 92),
      sigmaGrindset: r(15, 90),
      socialBattery: r(20, 90),
      npcVibes: r(10, 88),
      rizzLevel: r(15, 92),
      delusionLevel: r(20, 95),
      unhingedEnergy: r(10, 90),
      comebackEra: r(15, 88),
    },
    strengths: strengths[randomArchetype],
    weaknesses: weaknesses[randomArchetype],
    // Default control points — overwritten by MediaPipe in ScanPage
    faceLandmarks: {
      controlPoints: [
        { x: 0.72, y: 0.52 }, { x: 0.50, y: 0.18 }, { x: 0.50, y: 0.55 },
        { x: 0.78, y: 0.38 }, { x: 0.28, y: 0.52 }, { x: 0.50, y: 0.82 },
        { x: 0.68, y: 0.40 }, { x: 0.32, y: 0.40 }, { x: 0.60, y: 0.68 },
        { x: 0.40, y: 0.68 },
      ],
      boundingBox: { x: 0.1, y: 0.05, w: 0.8, h: 0.85 },
    },
    palette: theme.palette,
    fontPair: theme.fontPair,
  };
}
