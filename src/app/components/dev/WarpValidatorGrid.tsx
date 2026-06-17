import { useEffect, useRef, useState, useCallback } from "react";
import { RefreshCw, Star, Download } from "lucide-react";
import { renderPuppetWarp, applyOffsets, Point } from "../../../lib/warpEngine";
import { projectId, publicAnonKey } from "/utils/supabase/info";

const SERVER = `https://${projectId}.supabase.co/functions/v1/make-server-0c8a876c`;
const CARD_SIZE = 160;
const FACES_PER_PAGE = 50;
const COLS_OPTIONS = [5, 7, 10];

// Default control points for faces fetched from the web (no MediaPipe run)
const DEFAULT_SRC_POINTS: Point[] = [
  { x: 0.72, y: 0.52 }, { x: 0.50, y: 0.18 }, { x: 0.50, y: 0.55 },
  { x: 0.78, y: 0.38 }, { x: 0.28, y: 0.52 }, { x: 0.50, y: 0.82 },
  { x: 0.68, y: 0.40 }, { x: 0.32, y: 0.40 }, { x: 0.60, y: 0.68 },
  { x: 0.40, y: 0.68 },
];

interface FaceCard {
  id: string;
  imageUrl: string;
  name?: string;
  offsets: Point[] | null;
  reasoning?: string;
  rating: number | null;
  loading: boolean;
  error?: string;
}

async function fetchFaceUrls(count: number): Promise<Array<{ url: string; name?: string }>> {
  // randomuser.me provides portrait photos with consistent framing
  const results: Array<{ url: string; name?: string }> = [];
  const perRequest = Math.min(count, 100);
  const requests = Math.ceil(count / perRequest);

  for (let i = 0; i < requests; i++) {
    try {
      const res = await fetch(
        `https://randomuser.me/api/?results=${perRequest}&inc=picture,name&nat=us,gb,au,ca,nz`
      );
      const { results: users } = await res.json();
      for (const u of users) {
        results.push({
          url: u.picture.large,
          name: `${u.name.first} ${u.name.last}`,
        });
      }
    } catch (err) {
      console.warn("Failed to fetch face batch", err);
    }
    if (results.length >= count) break;
  }
  return results.slice(0, count);
}

async function generateWarpForFace(srcPoints: Point[]): Promise<{ offsets: Point[]; reasoning: string } | null> {
  try {
    const res = await fetch(`${SERVER}/warp/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
      body: JSON.stringify({ srcPoints, scores: {}, archetypeKey: "random" }),
    });
    if (!res.ok) return null;
    const data = await res.json();
    if (!data.offsets || data.offsets.length !== 10) return null;
    return data;
  } catch {
    return null;
  }
}

export function WarpValidatorGrid() {
  const [cards, setCards] = useState<FaceCard[]>([]);
  const [loading, setLoading] = useState(false);
  const [cols, setCols] = useState(7);
  const [totalRated, setTotalRated] = useState(0);
  const [faceCount, setFaceCount] = useState(50);
  const [useAiWarp, setUseAiWarp] = useState(true);

  const loadFaces = useCallback(async () => {
    setLoading(true);
    setCards([]);

    const faces = await fetchFaceUrls(faceCount);

    // Create placeholder cards immediately
    const initial: FaceCard[] = faces.map((f, i) => ({
      id: `face-${i}-${Date.now()}`,
      imageUrl: f.url,
      name: f.name,
      offsets: null,
      rating: null,
      loading: true,
    }));
    setCards(initial);
    setLoading(false);

    // Progressively generate warps
    const CONCURRENCY = 5;
    for (let i = 0; i < faces.length; i += CONCURRENCY) {
      const batch = initial.slice(i, i + CONCURRENCY);
      await Promise.all(
        batch.map(async (card) => {
          if (useAiWarp) {
            const result = await generateWarpForFace(DEFAULT_SRC_POINTS);
            setCards((prev) =>
              prev.map((c) =>
                c.id === card.id
                  ? { ...c, offsets: result?.offsets ?? null, reasoning: result?.reasoning, loading: false }
                  : c
              )
            );
          } else {
            setCards((prev) =>
              prev.map((c) => c.id === card.id ? { ...c, loading: false } : c)
            );
          }
        })
      );
    }
  }, [faceCount, useAiWarp]);

  const rateCard = async (id: string, rating: number) => {
    setCards((prev) => prev.map((c) => c.id === id ? { ...c, rating } : c));
    setTotalRated((n) => n + 1);

    const card = cards.find((c) => c.id === id);
    if (!card) return;

    try {
      await fetch(`${SERVER}/warp/ratings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
        body: JSON.stringify({
          faceImageUrl: card.imageUrl,
          faceName: card.name,
          srcPoints: DEFAULT_SRC_POINTS,
          generatedOffsets: card.offsets,
          rating,
          reasoning: card.reasoning,
          source: "validator_grid",
        }),
      });
    } catch (err) {
      console.warn("Failed to save validator rating", err);
    }
  };

  const exportRatings = () => {
    const rated = cards.filter((c) => c.rating !== null);
    const data = JSON.stringify(rated.map((c) => ({
      imageUrl: c.imageUrl,
      offsets: c.offsets,
      rating: c.rating,
      reasoning: c.reasoning,
    })), null, 2);
    const blob = new Blob([data], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = `warp-ratings-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const ratedCount = cards.filter((c) => c.rating !== null).length;

  return (
    <div style={{ minHeight: "100vh", background: "#08080f", color: "#e8e8f0", fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div style={{ padding: "16px 24px", borderBottom: "1px solid rgba(168,85,247,0.15)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "#a855f7", fontSize: 11, letterSpacing: 2 }}>WARPKIT</span>
          <span style={{ color: "#333355" }}>·</span>
          <span style={{ color: "#4ade80", fontSize: 10, padding: "2px 8px", borderRadius: 20, background: "rgba(74,222,128,0.1)", border: "1px solid rgba(74,222,128,0.3)" }}>
            PHASE 3 · VALIDATOR GRID
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
          <span style={{ color: "#8888aa", fontSize: 12 }}>
            {ratedCount}/{cards.length} rated
          </span>
          {ratedCount > 0 && (
            <button onClick={exportRatings} style={{ padding: "6px 12px", borderRadius: 6, background: "#1e1e35", border: "1px solid rgba(168,85,247,0.2)", color: "#e8e8f0", fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}>
              <Download size={12} /> Export JSON
            </button>
          )}
        </div>
      </div>

      {/* Toolbar */}
      <div style={{ padding: "12px 24px", borderBottom: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
        {/* Face count */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "#8888aa", fontSize: 12 }}>Faces:</span>
          {[25, 50, 100, 200].map((n) => (
            <button key={n} onClick={() => setFaceCount(n)} style={{ padding: "4px 10px", borderRadius: 6, fontSize: 12, cursor: "pointer", background: faceCount === n ? "#a855f7" : "#1e1e35", border: "1px solid rgba(168,85,247,0.2)", color: "#e8e8f0" }}>{n}</button>
          ))}
        </div>
        {/* Columns */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "#8888aa", fontSize: 12 }}>Columns:</span>
          {COLS_OPTIONS.map((n) => (
            <button key={n} onClick={() => setCols(n)} style={{ padding: "4px 10px", borderRadius: 6, fontSize: 12, cursor: "pointer", background: cols === n ? "#a855f7" : "#1e1e35", border: "1px solid rgba(168,85,247,0.2)", color: "#e8e8f0" }}>{n}</button>
          ))}
        </div>
        {/* AI warp toggle */}
        <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
          <input type="checkbox" checked={useAiWarp} onChange={(e) => setUseAiWarp(e.target.checked)} />
          <span style={{ color: "#8888aa", fontSize: 12 }}>AI-generated warps</span>
        </label>
        {/* Load button */}
        <button
          onClick={loadFaces}
          disabled={loading}
          style={{ padding: "8px 20px", borderRadius: 8, background: "#a855f7", border: "none", color: "#fff", fontSize: 13, cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8, opacity: loading ? 0.7 : 1 }}
        >
          {loading ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : null}
          {loading ? "Loading..." : `Load ${faceCount} faces`}
        </button>
      </div>

      {/* Grid */}
      <div
        style={{
          padding: 16,
          display: "grid",
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 8,
        }}
      >
        {cards.length === 0 && !loading && (
          <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "80px 0", color: "#333355" }}>
            <p style={{ fontSize: 16, marginBottom: 8 }}>No faces loaded yet.</p>
            <p style={{ fontSize: 13 }}>Hit "Load faces" to fetch portraits from randomuser.me and apply AI warps.</p>
          </div>
        )}
        {cards.map((card) => (
          <ValidatorCard key={card.id} card={card} onRate={(r) => rateCard(card.id, r)} />
        ))}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function ValidatorCard({ card, onRate }: { card: FaceCard; onRate: (r: number) => void }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [showWarp, setShowWarp] = useState(true);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      if (showWarp && card.offsets) {
        const dst = applyOffsets(DEFAULT_SRC_POINTS, card.offsets);
        renderPuppetWarp(ctx, img, DEFAULT_SRC_POINTS, dst, CARD_SIZE, CARD_SIZE, 0.38, "smooth");
      } else {
        ctx.clearRect(0, 0, CARD_SIZE, CARD_SIZE);
        ctx.drawImage(img, 0, 0, CARD_SIZE, CARD_SIZE);
      }
    };
    img.onerror = () => {
      ctx.fillStyle = "#1e1e35";
      ctx.fillRect(0, 0, CARD_SIZE, CARD_SIZE);
      ctx.fillStyle = "#555577";
      ctx.font = "10px monospace";
      ctx.textAlign = "center";
      ctx.fillText("failed to load", CARD_SIZE / 2, CARD_SIZE / 2);
    };
    img.src = card.imageUrl;
  }, [card.imageUrl, card.offsets, showWarp]);

  return (
    <div
      style={{
        borderRadius: 8,
        overflow: "hidden",
        border: `1px solid ${card.rating !== null ? `rgba(168,85,247,0.4)` : "rgba(255,255,255,0.05)"}`,
        background: "#111120",
        position: "relative",
      }}
    >
      {/* Canvas */}
      <div style={{ position: "relative" }} onClick={() => setShowWarp((w) => !w)}>
        <canvas
          ref={canvasRef}
          width={CARD_SIZE}
          height={CARD_SIZE}
          style={{ width: "100%", display: "block", cursor: "pointer" }}
          title="Click to toggle original/warped"
        />
        {card.loading && (
          <div style={{ position: "absolute", inset: 0, background: "rgba(0,0,0,0.6)", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <RefreshCw size={16} style={{ color: "#a855f7", animation: "spin 1s linear infinite" }} />
          </div>
        )}
        <div style={{ position: "absolute", top: 4, right: 4, padding: "2px 5px", borderRadius: 4, background: "rgba(0,0,0,0.6)", fontSize: 9, color: "#8888aa" }}>
          {showWarp && card.offsets ? "WARPED" : "ORIG"}
        </div>
      </div>

      {/* Star rating */}
      <div style={{ display: "flex", justifyContent: "center", gap: 2, padding: "4px 0", background: "#0a0a14" }}>
        {[1, 2, 3, 4, 5].map((r) => (
          <button
            key={r}
            onClick={() => onRate(r)}
            style={{ background: "none", border: "none", cursor: "pointer", padding: "1px 2px" }}
          >
            <Star
              size={12}
              fill={card.rating !== null && r <= card.rating ? "#FFD700" : "none"}
              color={card.rating !== null && r <= card.rating ? "#FFD700" : "#333355"}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
