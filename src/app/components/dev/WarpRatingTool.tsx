import { useEffect, useRef, useState } from "react";
import { RefreshCw, Star } from "lucide-react";
import { renderPuppetWarp, applyOffsets, makeThumb, Point } from "../../../lib/warpEngine";
import { projectId, publicAnonKey } from "/utils/supabase/info";
import { DEMO_ANALYSIS } from "../../../lib/archetypes";

const SERVER = `https://${projectId}.supabase.co/functions/v1/make-server-0c8a876c`;
const CANVAS_SIZE = 280;

interface GeneratedCard {
  id: string;
  faceThumb: string;
  srcPoints: Point[];
  offsets: Point[];
  reasoning: string;
  rating: number | null;
  saving: boolean;
}

export function WarpRatingTool() {
  const [cards, setCards] = useState<GeneratedCard[]>([]);
  const [generating, setGenerating] = useState(false);
  const [batchSize, setBatchSize] = useState(6);
  const [stats, setStats] = useState<{ totalExamples: number; totalRatings: number } | null>(null);

  useEffect(() => { fetchStats(); }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${SERVER}/warp/stats`, { headers: { Authorization: `Bearer ${publicAnonKey}` } });
      setStats(await res.json());
    } catch {}
  };

  const generateBatch = async () => {
    setGenerating(true);
    const sessionImage = sessionStorage.getItem("facecv_image");
    const sessionAnalysis = sessionStorage.getItem("facecv_analysis");
    const srcPoints: Point[] = DEMO_ANALYSIS.faceLandmarks.controlPoints;
    const scores = sessionAnalysis ? JSON.parse(sessionAnalysis).scores : DEMO_ANALYSIS.scores;
    const archetypeKey = sessionAnalysis ? JSON.parse(sessionAnalysis).archetype : "keyboard_warrior";

    const newCards: GeneratedCard[] = [];

    for (let i = 0; i < batchSize; i++) {
      try {
        const res = await fetch(`${SERVER}/warp/generate`, {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
          body: JSON.stringify({ srcPoints, scores, archetypeKey }),
        });

        if (!res.ok) continue;
        const { offsets, reasoning } = await res.json();
        if (!offsets || offsets.length !== 10) continue;

        const thumb = sessionImage
          ? await makeThumb(sessionImage, 256)
          : await makeThumb(DEMO_ANALYSIS.palette.bg, 256);

        newCards.push({
          id: crypto.randomUUID(),
          faceThumb: sessionImage || "",
          srcPoints,
          offsets,
          reasoning,
          rating: null,
          saving: false,
        });
      } catch (err) {
        console.warn("Failed to generate card", i, err);
      }
    }

    setCards((prev) => [...newCards, ...prev]);
    setGenerating(false);
  };

  const setRating = async (cardId: string, rating: number) => {
    setCards((prev) => prev.map((c) => c.id === cardId ? { ...c, rating, saving: true } : c));

    const card = cards.find((c) => c.id === cardId);
    if (!card) return;

    try {
      const thumb = card.faceThumb ? await makeThumb(card.faceThumb, 128) : "";
      await fetch(`${SERVER}/warp/ratings`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
        body: JSON.stringify({
          faceThumb: thumb,
          srcPoints: card.srcPoints,
          generatedOffsets: card.offsets,
          rating,
          reasoning: card.reasoning,
        }),
      });
      fetchStats();
    } catch (err) {
      console.warn("Failed to save rating", err);
    } finally {
      setCards((prev) => prev.map((c) => c.id === cardId ? { ...c, saving: false } : c));
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#08080f", color: "#e8e8f0", fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div style={{ padding: "16px 24px", borderBottom: "1px solid rgba(168,85,247,0.15)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "#a855f7", fontSize: 11, letterSpacing: 2 }}>WARPKIT</span>
          <span style={{ color: "#333355" }}>·</span>
          <span style={{ color: "#4da6ff", fontSize: 10, padding: "2px 8px", borderRadius: 20, background: "rgba(74,166,255,0.1)", border: "1px solid rgba(74,166,255,0.3)" }}>
            PHASE 2 · AI GENERATION + RATING
          </span>
        </div>
        {stats && (
          <span style={{ color: "#555577", fontSize: 12 }}>
            {stats.totalExamples} training examples · {stats.totalRatings} ratings collected
          </span>
        )}
      </div>

      {/* Controls */}
      <div style={{ padding: "20px 24px", borderBottom: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", gap: 16 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ color: "#8888aa", fontSize: 12 }}>Batch size:</span>
          {[3, 6, 10, 20].map((n) => (
            <button
              key={n}
              onClick={() => setBatchSize(n)}
              style={{ padding: "4px 10px", borderRadius: 6, fontSize: 12, cursor: "pointer", background: batchSize === n ? "#a855f7" : "#1e1e35", border: "1px solid rgba(168,85,247,0.2)", color: "#e8e8f0" }}
            >
              {n}
            </button>
          ))}
        </div>
        <button
          onClick={generateBatch}
          disabled={generating}
          style={{ padding: "8px 20px", borderRadius: 8, background: "#a855f7", border: "none", color: "#fff", fontSize: 13, cursor: generating ? "not-allowed" : "pointer", display: "flex", alignItems: "center", gap: 8, opacity: generating ? 0.7 : 1 }}
        >
          {generating ? <RefreshCw size={14} style={{ animation: "spin 1s linear infinite" }} /> : null}
          {generating ? `Generating ${batchSize} warps...` : `Generate ${batchSize} AI warps`}
        </button>
        {stats && stats.totalExamples === 0 && (
          <p style={{ color: "#fbbf24", fontSize: 12 }}>⚠ No training examples yet — go to Phase 1 first to add some puppet warp examples.</p>
        )}
      </div>

      {/* Cards grid */}
      <div style={{ padding: 24, display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 20 }}>
        {cards.length === 0 && !generating && (
          <div style={{ gridColumn: "1/-1", textAlign: "center", padding: "80px 0", color: "#333355" }}>
            <p style={{ fontSize: 16, marginBottom: 8 }}>No generated warps yet.</p>
            <p style={{ fontSize: 13 }}>Hit "Generate" above to have Kimi create warp configs based on your training data.</p>
          </div>
        )}
        {cards.map((card) => (
          <WarpCard key={card.id} card={card} onRate={(r) => setRating(card.id, r)} />
        ))}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
}

function WarpCard({ card, onRate }: { card: GeneratedCard; onRate: (r: number) => void }) {
  const origCanvasRef = useRef<HTMLCanvasElement>(null);
  const warpCanvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!card.faceThumb) return;
    const img = new Image();
    img.onload = () => {
      // Draw original
      const origCtx = origCanvasRef.current?.getContext("2d");
      if (origCtx) origCtx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);

      // Draw warped
      const warpCtx = warpCanvasRef.current?.getContext("2d");
      if (warpCtx) {
        const dstPoints = applyOffsets(card.srcPoints, card.offsets);
        renderPuppetWarp(warpCtx, img, card.srcPoints, dstPoints, CANVAS_SIZE, CANVAS_SIZE, 0.38, "smooth");
      }
    };
    img.src = card.faceThumb;
  }, [card]);

  return (
    <div style={{ background: "#111120", borderRadius: 12, border: "1px solid rgba(168,85,247,0.15)", overflow: "hidden" }}>
      {/* Side-by-side canvases */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr" }}>
        <div>
          <p style={{ fontSize: 9, color: "#555577", letterSpacing: 2, textAlign: "center", padding: "6px 0" }}>ORIGINAL</p>
          <canvas ref={origCanvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} style={{ width: "100%", display: "block" }} />
        </div>
        <div>
          <p style={{ fontSize: 9, color: "#a855f7", letterSpacing: 2, textAlign: "center", padding: "6px 0" }}>WARPED</p>
          <canvas ref={warpCanvasRef} width={CANVAS_SIZE} height={CANVAS_SIZE} style={{ width: "100%", display: "block" }} />
        </div>
      </div>

      {/* Reasoning */}
      <div style={{ padding: "10px 14px", borderTop: "1px solid rgba(255,255,255,0.04)" }}>
        <p style={{ color: "#8888aa", fontSize: 11, lineHeight: 1.5, fontStyle: "italic" }}>"{card.reasoning}"</p>
      </div>

      {/* Rating */}
      <div style={{ padding: "10px 14px", borderTop: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", gap: 6 }}>
          {[1, 2, 3, 4, 5].map((r) => (
            <button
              key={r}
              onClick={() => onRate(r)}
              disabled={card.saving}
              style={{
                background: "none", border: "none", cursor: "pointer", padding: 2,
                color: card.rating !== null && r <= card.rating ? "#FFD700" : "#333355",
                fontSize: 20,
              }}
            >
              <Star size={18} fill={card.rating !== null && r <= card.rating ? "#FFD700" : "none"} color={card.rating !== null && r <= card.rating ? "#FFD700" : "#333355"} />
            </button>
          ))}
        </div>
        {card.saving && <RefreshCw size={12} style={{ color: "#a855f7", animation: "spin 1s linear infinite" }} />}
        {card.rating !== null && !card.saving && <span style={{ color: "#4ade80", fontSize: 11 }}>Saved</span>}
      </div>
    </div>
  );
}
