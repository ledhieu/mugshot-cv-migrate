export type ArchetypeKey =
  | "office_npc"
  | "main_character"
  | "keyboard_warrior"
  | "toxic_teammate"
  | "cucumber"
  | "sigma"
  | "chronically_online"
  | "unhinged_bestie"
  | "npc_sidequest"
  | "underdog_arc";

export interface AnalysisScores {
  charisma: number;
  mainCharacterEnergy: number;
  toxicityLevel: number;
  sigmaGrindset: number;
  socialBattery: number;
  npcVibes: number;
  rizzLevel: number;
  delusionLevel: number;
  unhingedEnergy: number;
  comebackEra: number;
}

export interface FaceLandmarks {
  controlPoints: Array<{ x: number; y: number }>;
  boundingBox: { x: number; y: number; w: number; h: number };
}

export interface CulturalAesthetic {
  name: string;
  tagline: string;       // the short deadpan descriptor
  philosophy: string;    // one punchy line that sums up the worldview
}

export interface FaceAnalysis {
  archetype: ArchetypeKey;
  title: string;
  bio: string;
  detectedFeatures: string[];
  scores: AnalysisScores;
  strengths: string[];
  weaknesses: string[];
  faceLandmarks: FaceLandmarks;
  palette: {
    bg: string;
    primary: string;
    secondary: string;
    text: string;
    muted: string;
  };
  fontPair: {
    display: string;
    body: string;
  };
}

export interface ArchetypeTheme {
  key: ArchetypeKey;
  title: string;
  emoji: string;
  aesthetic: CulturalAesthetic;
  palette: {
    bg: string;
    primary: string;
    secondary: string;
    text: string;
    muted: string;
  };
  fontPair: {
    display: string;
    body: string;
  };
}

export const ARCHETYPES: Record<ArchetypeKey, ArchetypeTheme> = {
  office_npc: {
    key: "office_npc",
    title: "The Office NPC",
    emoji: "🖥️",
    aesthetic: {
      name: "IKEA",
      tagline: "Hates clutter.\nEspecially emotional clutter.",
      philosophy: "Built for purpose. Assembled alone.",
    },
    palette: {
      bg: "#0d0d10",
      primary: "#0058A3",
      secondary: "#1a1a22",
      text: "#e8e8ee",
      muted: "#5a6a7a",
    },
    fontPair: { display: "Courier New", body: "Arial" },
  },

  main_character: {
    key: "main_character",
    title: "Main Character",
    emoji: "⭐",
    aesthetic: {
      name: "Memphis",
      tagline: "Chaos.\nBut color coordinated.",
      philosophy: "Every room. Your movie set.",
    },
    palette: {
      bg: "#0a0500",
      primary: "#FFD700",
      secondary: "#ff3366",
      text: "#fff8e1",
      muted: "#b8a000",
    },
    fontPair: { display: "Playfair Display", body: "Lato" },
  },

  keyboard_warrior: {
    key: "keyboard_warrior",
    title: "The Keyboard Warrior",
    emoji: "⌨️",
    aesthetic: {
      name: "Cyberpunk",
      tagline: "Owns more cables than friends.",
      philosophy: "The internet was a mistake. Still clocked in.",
    },
    palette: {
      bg: "#0D0D0D",
      primary: "#00FF41",
      secondary: "#003300",
      text: "#00FF41",
      muted: "#005500",
    },
    fontPair: { display: "Share Tech Mono", body: "IBM Plex Mono" },
  },

  toxic_teammate: {
    key: "toxic_teammate",
    title: "The Toxic Teammate",
    emoji: "🔥",
    aesthetic: {
      name: "Brutalist",
      tagline: "Makes beautiful things look illegal.",
      philosophy: "The concrete is raw. The deadline was met.",
    },
    palette: {
      bg: "#111111",
      primary: "#FF4500",
      secondary: "#222222",
      text: "#f5f5f5",
      muted: "#888888",
    },
    fontPair: { display: "Anton", body: "Open Sans" },
  },

  cucumber: {
    key: "cucumber",
    title: "The Cucumber",
    emoji: "🥒",
    aesthetic: {
      name: "Muji",
      tagline: "Looks like they have opinions.\nThey don't.",
      philosophy: "The neutrals were intentional. The silence was too.",
    },
    palette: {
      bg: "#f5f0eb",
      primary: "#8b7355",
      secondary: "#ede8e0",
      text: "#2a2218",
      muted: "#b5a898",
    },
    fontPair: { display: "Nunito", body: "Quicksand" },
  },

  sigma: {
    key: "sigma",
    title: "The Sigma",
    emoji: "🐺",
    aesthetic: {
      name: "Bauhaus",
      tagline: "If it doesn't serve a purpose,\nneither should it exist.",
      philosophy: "Everything serves a function. Including the exit.",
    },
    palette: {
      bg: "#0a0a0a",
      primary: "#E63312",
      secondary: "#1a1a1a",
      text: "#f0f0f0",
      muted: "#666666",
    },
    fontPair: { display: "Oswald", body: "Roboto" },
  },

  chronically_online: {
    key: "chronically_online",
    title: "The Chronically Online",
    emoji: "📱",
    aesthetic: {
      name: "Y2K",
      tagline: "Never emotionally recovered from 2007.",
      philosophy: "Still buffering. Has been since dial-up.",
    },
    palette: {
      bg: "#0a0a14",
      primary: "#c0c8ff",
      secondary: "#1a1a2e",
      text: "#e8e8ff",
      muted: "#7878aa",
    },
    fontPair: { display: "Righteous", body: "Nunito Sans" },
  },

  unhinged_bestie: {
    key: "unhinged_bestie",
    title: "The Unhinged Bestie",
    emoji: "🎉",
    aesthetic: {
      name: "Maximalism",
      tagline: "Owns thirty tabs.\nCalls it focus.",
      philosophy: "More is more. The chaos is the system.",
    },
    palette: {
      bg: "#1a0010",
      primary: "#FF69B4",
      secondary: "#2d0020",
      text: "#ffe4f0",
      muted: "#c2185b",
    },
    fontPair: { display: "Pacifico", body: "Varela Round" },
  },

  npc_sidequest: {
    key: "npc_sidequest",
    title: "NPC Sidequest",
    emoji: "👾",
    aesthetic: {
      name: "Swiss Design",
      tagline: "Feelings should align to the grid.",
      philosophy: "The function is documented. The grid was consulted.",
    },
    palette: {
      bg: "#0a0c10",
      primary: "#4a90d9",
      secondary: "#141820",
      text: "#d8e0ea",
      muted: "#5a6a80",
    },
    fontPair: { display: "VT323", body: "IBM Plex Mono" },
  },

  underdog_arc: {
    key: "underdog_arc",
    title: "The Underdog Arc",
    emoji: "💪",
    aesthetic: {
      name: "Frutiger Aero",
      tagline: "Still believes technology should make people happy.",
      philosophy: "The comeback is in progress. Has been since 2009.",
    },
    palette: {
      bg: "#050e1a",
      primary: "#4da6ff",
      secondary: "#0a1f35",
      text: "#ddeeff",
      muted: "#4a8ab5",
    },
    fontPair: { display: "Oswald", body: "Merriweather" },
  },
};

export const SCORE_LABELS: Record<keyof AnalysisScores, string> = {
  charisma: "Charisma",
  mainCharacterEnergy: "Main Character",
  toxicityLevel: "Toxicity",
  sigmaGrindset: "Sigma Grindset",
  socialBattery: "Social Battery",
  npcVibes: "NPC Vibes",
  rizzLevel: "Rizz",
  delusionLevel: "Delusion",
  unhingedEnergy: "Unhinged",
  comebackEra: "Comeback Era",
};

export const DEMO_ANALYSIS: FaceAnalysis = {
  archetype: "keyboard_warrior",
  title: "The Keyboard Warrior",
  bio: "You own this argument. You have receipts. The internet was a mistake and you are its most committed employee. Still typing.",
  detectedFeatures: ["square jaw", "close-set eyes", "angular eyebrows", "high nose bridge"],
  scores: {
    charisma: 40,
    mainCharacterEnergy: 70,
    toxicityLevel: 95,
    sigmaGrindset: 75,
    socialBattery: 30,
    npcVibes: 10,
    rizzLevel: 45,
    delusionLevel: 80,
    unhingedEnergy: 88,
    comebackEra: 35,
  },
  strengths: [
    "Wins every argument. Eventually.",
    "Has a folder. Has receipts.",
    "Passion that could power a data center.",
  ],
  weaknesses: [
    "Still thinking about it. From 2019.",
    "'Calm down' does not compute.",
    "Never described as chill. Not once.",
  ],
  faceLandmarks: {
    controlPoints: [
      { x: 0.72, y: 0.52 }, { x: 0.50, y: 0.18 }, { x: 0.50, y: 0.55 },
      { x: 0.78, y: 0.38 }, { x: 0.28, y: 0.52 }, { x: 0.50, y: 0.82 },
      { x: 0.68, y: 0.40 }, { x: 0.32, y: 0.40 }, { x: 0.60, y: 0.68 },
      { x: 0.40, y: 0.68 },
    ],
    boundingBox: { x: 0.1, y: 0.05, w: 0.8, h: 0.85 },
  },
  palette: {
    bg: "#0D0D0D",
    primary: "#00FF41",
    secondary: "#003300",
    text: "#00FF41",
    muted: "#005500",
  },
  fontPair: { display: "Share Tech Mono", body: "IBM Plex Mono" },
};
