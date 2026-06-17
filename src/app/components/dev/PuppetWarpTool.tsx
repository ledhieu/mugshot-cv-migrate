import { useEffect, useRef, useState, useCallback } from "react";
import { RotateCcw, Save, Upload, RefreshCw, Trash2, Scissors } from "lucide-react";
import { renderPuppetWarp, makeThumb, computeOffsets, Point, WarpExample, FalloffType, BoundaryPins } from "../../../lib/warpEngine";
import { projectId, publicAnonKey } from "/utils/supabase/info";

const SERVER = `https://${projectId}.supabase.co/functions/v1/make-server-0c8a876c`;
const CANVAS_SIZE = 400;

const DEFAULT_POINTS: Point[] = [
  { x: 0.72, y: 0.52 }, { x: 0.50, y: 0.18 }, { x: 0.50, y: 0.55 },
  { x: 0.78, y: 0.38 }, { x: 0.28, y: 0.52 }, { x: 0.50, y: 0.82 },
  { x: 0.68, y: 0.40 }, { x: 0.32, y: 0.40 }, { x: 0.60, y: 0.68 },
  { x: 0.40, y: 0.68 },
];

const POINT_LABELS = [
  "Charisma", "Main Char", "Toxicity", "Sigma", "Social Bat.",
  "NPC Vibes", "Rizz", "Delusion", "Unhinged", "Comeback",
];
const POINT_COLORS = [
  "#a855f7","#FFD700","#FF4500","#E63312","#4da6ff",
  "#9ca3af","#FF69B4","#c0c8ff","#FF69B4","#00FF41",
];

const HANDLE_RADIUS = 8;
const BOUNDARY_HANDLE = 7; // square half-size in px

// 10 angles matching the radar axes (same order as DEFAULT_POINTS / AXES)
const AXIS_ANGLES = Array.from({ length: 10 }, (_, i) =>
  (i * 2 * Math.PI) / 10 - Math.PI / 2
);

// Default boundary SOURCE pins: evenly around face center in image space
// Face center at (0.5, 0.40), radius 0.46 (matching faceRadius in warpEngine)
function defaultBoundarySrc(): Point[] {
  const cx = 0.5, cy = 0.40, r = 0.46;
  return AXIS_ANGLES.map((a) => ({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r }));
}

// Default boundary DEST pins: start AT the face edge (same as src = no initial deformation).
// User drags them outward toward the polygon boundary to stretch the face edge.
function defaultBoundaryDst(): Point[] {
  return defaultBoundarySrc(); // identity mapping by default — pins sit on the face
}

interface SavedExample { id: string; createdAt: string; qualityRating?: number; notes?: string }

/** Crop an image data-URL to a square and return a new data-URL. */
function squareCrop(src: string): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const s = Math.min(img.width, img.height);
      const c = document.createElement("canvas");
      c.width = s; c.height = s;
      c.getContext("2d")!.drawImage(
        img,
        (img.width - s) / 2, (img.height - s) / 2, s, s,
        0, 0, s, s
      );
      resolve(c.toDataURL("image/jpeg", 0.92));
    };
    img.src = src;
  });
}

export function PuppetWarpTool() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  // Store image as base64 string — avoids ref timing issues entirely
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [dstPoints, setDstPoints] = useState<Point[]>([...DEFAULT_POINTS]);
  const [dragging, setDragging] = useState<number | null>(null);
  // Boundary pins: dragging index is offset by 1000 to distinguish from normal pins
  const [boundaryDst, setBoundaryDst] = useState<Point[]>(() => defaultBoundaryDst());
  const [showHandles, setShowHandles] = useState(true);
  const [showBoundaryPins, setShowBoundaryPins] = useState(true);
  const [showMesh, setShowMesh] = useState(false);
  const [radius, setRadius] = useState(0.38);
  const [falloff, setFalloff] = useState<FalloffType>("smooth");
  const [notes, setNotes] = useState("");
  const [rating, setRating] = useState(3);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [removingBg, setRemovingBg] = useState(false);
  const [savedExamples, setSavedExamples] = useState<SavedExample[]>([]);
  const [stats, setStats] = useState<{ totalExamples: number; totalRatings: number } | null>(null);

  // ── Load session image on mount ─────────────────────────────────
  useEffect(() => {
    const stored = sessionStorage.getItem("facecv_image");
    if (stored) setImageBase64(stored);
    fetchStats();
    fetchExamples();
  }, []);

  const fetchStats = async () => {
    try {
      const res = await fetch(`${SERVER}/warp/stats`, { headers: { Authorization: `Bearer ${publicAnonKey}` } });
      setStats(await res.json());
    } catch {}
  };

  const fetchExamples = async () => {
    try {
      const res = await fetch(`${SERVER}/warp/examples`, { headers: { Authorization: `Bearer ${publicAnonKey}` } });
      setSavedExamples(await res.json());
    } catch {}
  };

  // ── Render ─────────────────────────────────────────────────────────────────
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !imageBase64) return;
    const ctx = canvas.getContext("2d")!;

    const img = new Image();
    img.onload = () => {
      // Build boundary pins
      const bSrc = defaultBoundarySrc();
      const bPins: BoundaryPins = { src: bSrc, dst: boundaryDst, radius: 0.65 };

      // Puppet warp with boundary pins
      renderPuppetWarp(ctx, img, DEFAULT_POINTS, dstPoints, CANVAS_SIZE, CANVAS_SIZE, radius, falloff, showMesh, bPins);

      if (!showHandles) return;

      // Influence radius circles for internal pins
      dstPoints.forEach((dp, i) => {
        const x = dp.x * CANVAS_SIZE;
        const y = dp.y * CANVAS_SIZE;
        const r = radius * CANVAS_SIZE;
        ctx.beginPath();
        ctx.arc(x, y, r, 0, 2 * Math.PI);
        ctx.strokeStyle = `${POINT_COLORS[i]}22`;
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Displacement lines: src → dst
      DEFAULT_POINTS.forEach((sp, i) => {
        const dp = dstPoints[i];
        if (Math.hypot(dp.x - sp.x, dp.y - sp.y) < 0.005) return;
        ctx.beginPath();
        ctx.strokeStyle = `${POINT_COLORS[i]}66`;
        ctx.lineWidth = 1;
        ctx.setLineDash([3, 3]);
        ctx.moveTo(sp.x * CANVAS_SIZE, sp.y * CANVAS_SIZE);
        ctx.lineTo(dp.x * CANVAS_SIZE, dp.y * CANVAS_SIZE);
        ctx.stroke();
        ctx.setLineDash([]);
      });

      // Ghost original source pin positions
      DEFAULT_POINTS.forEach((sp) => {
        ctx.beginPath();
        ctx.arc(sp.x * CANVAS_SIZE, sp.y * CANVAS_SIZE, 3, 0, 2 * Math.PI);
        ctx.fillStyle = "rgba(255,255,255,0.18)";
        ctx.fill();
      });

      // Internal control point handles (circles)
      dstPoints.forEach((dp, i) => {
        const x = dp.x * CANVAS_SIZE;
        const y = dp.y * CANVAS_SIZE;
        ctx.beginPath();
        ctx.arc(x, y, HANDLE_RADIUS + 4, 0, 2 * Math.PI);
        ctx.fillStyle = `${POINT_COLORS[i]}28`;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(x, y, HANDLE_RADIUS, 0, 2 * Math.PI);
        ctx.fillStyle = POINT_COLORS[i];
        ctx.shadowColor = POINT_COLORS[i];
        ctx.shadowBlur = 10;
        ctx.fill();
        ctx.shadowBlur = 0;
        ctx.font = "bold 9px monospace";
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), x, y);
      });

      // Boundary pins — square handles (different shape = distinct purpose)
      if (showBoundaryPins) {
        boundaryDst.forEach((bp, i) => {
          const x = bp.x * CANVAS_SIZE;
          const y = bp.y * CANVAS_SIZE;
          const h = BOUNDARY_HANDLE;
          ctx.fillStyle = "rgba(255,255,255,0.12)";
          ctx.fillRect(x - h - 2, y - h - 2, (h + 2) * 2, (h + 2) * 2);
          ctx.fillStyle = "#ffffff";
          ctx.strokeStyle = "rgba(0,0,0,0.5)";
          ctx.lineWidth = 1;
          ctx.fillRect(x - h, y - h, h * 2, h * 2);
          ctx.strokeRect(x - h, y - h, h * 2, h * 2);
          ctx.font = "bold 8px monospace";
          ctx.fillStyle = "#240703";
          ctx.textAlign = "center";
          ctx.textBaseline = "middle";
          ctx.fillText(`B${i}`, x, y);
        });
      }
    };
    img.src = imageBase64;
  }, [imageBase64, dstPoints, boundaryDst, showHandles, showBoundaryPins, showMesh, radius, falloff]);

  // ── Pointer events ──────────────────────────────────────────────
  const ptFromEvent = (e: React.PointerEvent<HTMLCanvasElement>): Point => {
    const rect = canvasRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = ptFromEvent(e);
    let closest = -1;
    let minD = (HANDLE_RADIUS * 3) / CANVAS_SIZE;

    // Check internal control points
    dstPoints.forEach((dp, i) => {
      const d = Math.hypot(pt.x - dp.x, pt.y - dp.y);
      if (d < minD) { minD = d; closest = i; }
    });

    // Check boundary pins (offset index by 1000)
    if (showBoundaryPins) {
      boundaryDst.forEach((bp, i) => {
        const d = Math.hypot(pt.x - bp.x, pt.y - bp.y);
        if (d < minD) { minD = d; closest = 1000 + i; }
      });
    }

    if (closest >= 0) {
      setDragging(closest);
      (e.target as HTMLCanvasElement).setPointerCapture(e.pointerId);
    }
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (dragging === null) return;
    const pt = ptFromEvent(e);
    if (dragging >= 1000) {
      // Boundary pin
      const idx = dragging - 1000;
      setBoundaryDst((prev) => {
        const next = [...prev];
        next[idx] = pt;
        return next;
      });
    } else {
      setDstPoints((prev) => {
        const next = [...prev];
        next[dragging] = pt;
        return next;
      });
    }
  };

  const onPointerUp = () => setDragging(null);

  // ── File load ────────────────────────────────────────────────────
  const handleFileLoad = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      const raw = ev.target?.result as string;
      const cropped = await squareCrop(raw);
      setImageBase64(cropped);
      setDstPoints([...DEFAULT_POINTS]); // reset warp on new image
    };
    reader.readAsDataURL(file);
    // Reset input so same file can be re-loaded
    e.target.value = "";
  };

  // ── Background removal ────────────────────────────────────────────
  const handleRemoveBg = async () => {
    if (!imageBase64) return;
    setRemovingBg(true);
    try {
      const { removeBackground } = await import("../../../lib/removeBackground");
      const result = await removeBackground(imageBase64);
      const cropped = await squareCrop(result);
      setImageBase64(cropped);
    } catch (err) {
      console.error("BG removal failed:", err);
    } finally {
      setRemovingBg(false);
    }
  };

  // ── Save ─────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!imageBase64) return;
    setSaving(true);
    try {
      const thumb = await makeThumb(imageBase64, 256);
      const offsets = computeOffsets(DEFAULT_POINTS, dstPoints);

      const body: Omit<WarpExample, "id" | "createdAt"> = {
        faceThumb: thumb,
        srcPoints: DEFAULT_POINTS,
        dstPoints,
        offsets,
        notes,
        qualityRating: rating,
      };

      const res = await fetch(`${SERVER}/warp/examples`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${publicAnonKey}` },
        body: JSON.stringify(body),
      });

      if (res.ok) {
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
        setNotes("");
        fetchStats();
        fetchExamples();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`${SERVER}/warp/examples/${id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${publicAnonKey}` },
    });
    fetchStats();
    fetchExamples();
  };

  const handleReset = () => {
    setDstPoints([...DEFAULT_POINTS]);
    setBoundaryDst(defaultBoundaryDst());
  };

  // ── Render ───────────────────────────────────────────────────────
  return (
    <div style={{ minHeight: "100vh", background: "#08080f", color: "#e8e8f0", fontFamily: "system-ui, sans-serif" }}>
      {/* Header */}
      <div style={{ padding: "14px 24px", borderBottom: "1px solid rgba(168,85,247,0.15)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ color: "#a855f7", fontSize: 11, letterSpacing: 2 }}>WARPKIT</span>
          <span style={{ color: "#333355" }}>·</span>
          <span style={{ color: "#fbbf24", fontSize: 10, padding: "2px 8px", borderRadius: 20, background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)" }}>
            PHASE 1 · PUPPET WARP
          </span>
        </div>
        {stats && (
          <span style={{ color: "#555577", fontSize: 12 }}>
            {stats.totalExamples} examples · {stats.totalRatings} ratings
          </span>
        )}
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 300px", minHeight: "calc(100vh - 57px)" }}>
        {/* Canvas area */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 32, gap: 16 }}>

          {/* Canvas / upload drop zone */}
          {!imageBase64 ? (
            <div
              onClick={() => fileRef.current?.click()}
              style={{
                width: CANVAS_SIZE, height: CANVAS_SIZE,
                border: "2px dashed rgba(168,85,247,0.3)", borderRadius: 12,
                display: "flex", flexDirection: "column", alignItems: "center",
                justifyContent: "center", gap: 16, cursor: "pointer",
                background: "#0d0d18",
              }}
            >
              <Upload size={32} style={{ color: "#555577" }} />
              <p style={{ color: "#555577", fontSize: 14, textAlign: "center" }}>
                Click to upload a face image
              </p>
              <p style={{ color: "#333355", fontSize: 12 }}>
                Or scan a face in the main app first — it loads automatically
              </p>
            </div>
          ) : (
            <canvas
              ref={canvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              style={{
                width: CANVAS_SIZE, height: CANVAS_SIZE,
                borderRadius: 12,
                border: "1px solid rgba(168,85,247,0.25)",
                cursor: dragging !== null ? "grabbing" : "crosshair",
                touchAction: "none",
              }}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
            />
          )}

          {/* Controls row */}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
            <button onClick={() => fileRef.current?.click()} style={btnStyle("#1e1e35")}>
              <Upload size={13} /> Load image
            </button>
            <button
              onClick={handleRemoveBg}
              disabled={!imageBase64 || removingBg}
              style={{ ...btnStyle("#1a0933"), opacity: !imageBase64 || removingBg ? 0.5 : 1 }}
            >
              {removingBg
                ? <RefreshCw size={13} style={{ animation: "spin 1s linear infinite" }} />
                : <Scissors size={13} />}
              {removingBg ? "Removing bg..." : "Remove bg"}
            </button>
            <button onClick={handleReset} disabled={!imageBase64} style={{ ...btnStyle("#1e1e35"), opacity: !imageBase64 ? 0.4 : 1 }}>
              <RotateCcw size={13} /> Reset
            </button>
            <button onClick={() => setShowHandles((h) => !h)} style={btnStyle(showHandles ? "#2d1255" : "#1e1e35")}>
              {showHandles ? "Hide" : "Show"} handles
            </button>
            <button onClick={() => setShowBoundaryPins((b) => !b)} style={btnStyle(showBoundaryPins ? "#1a2d0d" : "#1e1e35")}>
              {showBoundaryPins ? "Hide" : "Show"} edge pins
            </button>
            <button onClick={() => setShowMesh((m) => !m)} style={btnStyle(showMesh ? "#0d2a1a" : "#1e1e35")}>
              {showMesh ? "Hide" : "Show"} mesh
            </button>
          </div>

          {/* Falloff controls */}
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", justifyContent: "center" }}>
            {/* Radius slider */}
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ color: "#8888aa", fontSize: 11, whiteSpace: "nowrap" }}>Radius</span>
              <input
                type="range"
                min={0.1}
                max={0.8}
                step={0.01}
                value={radius}
                onChange={(e) => setRadius(Number(e.target.value))}
                style={{ width: 100, accentColor: "#a855f7", cursor: "pointer" }}
              />
              <span style={{ color: "#a855f7", fontSize: 11, fontFamily: "monospace", width: 36 }}>
                {Math.round(radius * 100)}%
              </span>
            </div>

            {/* Falloff type */}
            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
              <span style={{ color: "#8888aa", fontSize: 11 }}>Falloff</span>
              {(["smooth", "sharp", "linear", "root"] as FalloffType[]).map((f) => (
                <button
                  key={f}
                  onClick={() => setFalloff(f)}
                  style={{
                    padding: "3px 9px", borderRadius: 5, fontSize: 11, cursor: "pointer",
                    background: falloff === f ? "#a855f7" : "#1e1e35",
                    border: "1px solid rgba(168,85,247,0.2)",
                    color: falloff === f ? "#fff" : "#8888aa",
                    textTransform: "capitalize",
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>
          <input ref={fileRef} type="file" accept="image/*" style={{ display: "none" }} onChange={handleFileLoad} />

          {/* Point legend */}
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, maxWidth: CANVAS_SIZE, justifyContent: "center" }}>
            {POINT_LABELS.map((label, i) => (
              <span key={i} style={{ display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: "#8888aa" }}>
                <span style={{ width: 8, height: 8, borderRadius: "50%", background: POINT_COLORS[i], display: "inline-block" }} />
                {i}: {label}
              </span>
            ))}
          </div>
        </div>

        {/* Sidebar */}
        <div style={{ borderLeft: "1px solid rgba(168,85,247,0.1)", padding: 20, display: "flex", flexDirection: "column", gap: 18, overflowY: "auto" }}>

          {/* Save form */}
          <div style={{ background: "#111120", borderRadius: 10, padding: 16, border: "1px solid rgba(168,85,247,0.15)" }}>
            <p style={{ color: "#a855f7", fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>SAVE EXAMPLE</p>

            <p style={{ color: "#8888aa", fontSize: 11, marginBottom: 8 }}>Quality rating</p>
            <div style={{ display: "flex", gap: 6, marginBottom: 12 }}>
              {[1, 2, 3, 4, 5].map((r) => (
                <button
                  key={r}
                  onClick={() => setRating(r)}
                  style={{
                    width: 32, height: 32, borderRadius: 6,
                    background: rating >= r ? "#a855f7" : "#1e1e35",
                    border: "1px solid rgba(168,85,247,0.2)",
                    color: "#fff", fontSize: 13, cursor: "pointer",
                  }}
                >
                  {r}
                </button>
              ))}
            </div>

            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Notes about this warp..."
              style={{
                width: "100%", padding: "8px 10px", borderRadius: 8,
                background: "#1e1e35", border: "1px solid rgba(168,85,247,0.2)",
                color: "#e8e8f0", fontSize: 12, resize: "vertical", minHeight: 60,
                fontFamily: "inherit", boxSizing: "border-box",
              }}
            />

            <button
              onClick={handleSave}
              disabled={!imageBase64 || saving}
              style={{
                ...btnStyle(saved ? "#14532d" : "#a855f7"),
                width: "100%", marginTop: 10,
                justifyContent: "center",
                opacity: !imageBase64 || saving ? 0.5 : 1,
              }}
            >
              {saving
                ? <RefreshCw size={13} style={{ animation: "spin 1s linear infinite" }} />
                : <Save size={13} />}
              {saved ? "Saved!" : saving ? "Saving..." : "Save warp example"}
            </button>
          </div>

          {/* Live offsets */}
          <div style={{ background: "#111120", borderRadius: 10, padding: 16, border: "1px solid rgba(168,85,247,0.08)" }}>
            <p style={{ color: "#555577", fontSize: 11, letterSpacing: 2, marginBottom: 10 }}>CURRENT OFFSETS</p>
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              {DEFAULT_POINTS.map((sp, i) => {
                const dp = dstPoints[i];
                const dx = dp.x - sp.x;
                const dy = dp.y - sp.y;
                const moved = Math.hypot(dx, dy) > 0.003;
                return (
                  <div key={i} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ width: 7, height: 7, borderRadius: "50%", background: POINT_COLORS[i], flexShrink: 0 }} />
                    <span style={{ color: "#444466", fontSize: 10, fontFamily: "monospace", width: 14 }}>{i}</span>
                    <span style={{ color: moved ? "#e8e8f0" : "#2a2a44", fontSize: 10, fontFamily: "monospace", flex: 1 }}>
                      {dx >= 0 ? "+" : ""}{dx.toFixed(3)}, {dy >= 0 ? "+" : ""}{dy.toFixed(3)}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Saved examples */}
          {savedExamples.length > 0 && (
            <div style={{ background: "#111120", borderRadius: 10, padding: 16, border: "1px solid rgba(168,85,247,0.08)" }}>
              <p style={{ color: "#555577", fontSize: 11, letterSpacing: 2, marginBottom: 10 }}>
                SAVED ({savedExamples.length})
              </p>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {savedExamples.map((ex) => (
                  <div key={ex.id} style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8 }}>
                    <div>
                      <span style={{ color: "#FFD700", fontSize: 12 }}>
                        {"★".repeat(ex.qualityRating ?? 3)}
                        <span style={{ color: "#333355" }}>{"★".repeat(5 - (ex.qualityRating ?? 3))}</span>
                      </span>
                      {ex.notes && (
                        <p style={{ color: "#555577", fontSize: 10, marginTop: 2 }}>
                          {ex.notes.slice(0, 35)}{ex.notes.length > 35 ? "…" : ""}
                        </p>
                      )}
                      <p style={{ color: "#333355", fontSize: 9 }}>
                        {new Date(ex.createdAt).toLocaleString()}
                      </p>
                    </div>
                    <button
                      onClick={() => handleDelete(ex.id)}
                      style={{ background: "none", border: "none", color: "#444466", cursor: "pointer", padding: 4, flexShrink: 0 }}
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}

function btnStyle(bg: string): React.CSSProperties {
  return {
    padding: "7px 13px", borderRadius: 8, background: bg,
    border: "1px solid rgba(168,85,247,0.2)", color: "#e8e8f0",
    fontSize: 12, cursor: "pointer", display: "flex", alignItems: "center", gap: 6,
  };
}
