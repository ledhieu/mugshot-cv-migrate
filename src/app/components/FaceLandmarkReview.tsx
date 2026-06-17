import { useEffect, useRef } from "react";
import { RotateCcw, ArrowRight } from "lucide-react";
import { FaceLandmarks } from "../../lib/archetypes";

interface FaceLandmarkReviewProps {
  image: string;
  landmarks: FaceLandmarks;
  elapsedMs: number;
  onContinue: () => void;
  onRetake: () => void;
}

// Labels and colors for each of the 10 control points
const POINT_META = [
  { label: "Charisma",       region: "R. Cheek",   color: "#240703" },
  { label: "Main Character", region: "Forehead",    color: "#FFD700" },
  { label: "Toxicity",       region: "Nose Tip",    color: "#FF4500" },
  { label: "Sigma",          region: "R. Temple",   color: "#E63312" },
  { label: "Social Battery", region: "L. Cheek",    color: "#4da6ff" },
  { label: "NPC Vibes",      region: "Chin",        color: "#9ca3af" },
  { label: "Rizz",           region: "R. Eye",      color: "#FF69B4" },
  { label: "Delusion",       region: "L. Eye",      color: "#c0c8ff" },
  { label: "Unhinged",       region: "R. Mouth",    color: "#FF69B4" },
  { label: "Comeback Era",   region: "L. Mouth",    color: "#00FF41" },
];

export function FaceLandmarkReview({
  image,
  landmarks,
  elapsedMs,
  onContinue,
  onRetake,
}: FaceLandmarkReviewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const hasRealLandmarks =
    landmarks.controlPoints.length === 10 &&
    !landmarks.controlPoints.every((p) => p.x === 0.5 && p.y === 0.5);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const img = new Image();
    img.onload = () => {
      const size = 320;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      canvas.style.width = `${size}px`;
      canvas.style.height = `${size}px`;
      ctx.scale(dpr, dpr);

      // Draw face image
      ctx.drawImage(img, 0, 0, size, size);

      // Dim overlay so dots stand out
      ctx.fillStyle = "rgba(0,0,0,0.25)";
      ctx.fillRect(0, 0, size, size);

      // Draw bounding box used for crop
      const bb = landmarks.boundingBox;
      ctx.strokeStyle = "rgba(255,255,255,0.35)";
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.strokeRect(bb.x * size, bb.y * size, bb.w * size, bb.h * size);
      ctx.setLineDash([]);

      // Draw connection lines between points (skeleton)
      const pairs = [[6, 7], [8, 9], [0, 4], [1, 5], [3, 9], [2, 5]];
      ctx.lineWidth = 0.75;
      for (const [a, b] of pairs) {
        const pa = landmarks.controlPoints[a];
        const pb = landmarks.controlPoints[b];
        ctx.beginPath();
        ctx.strokeStyle = "rgba(255,255,255,0.15)";
        ctx.moveTo(pa.x * size, pa.y * size);
        ctx.lineTo(pb.x * size, pb.y * size);
        ctx.stroke();
      }

      // Draw control points
      landmarks.controlPoints.forEach((pt, i) => {
        const meta = POINT_META[i];
        const x = pt.x * size;
        const y = pt.y * size;

        // Outer glow ring
        ctx.beginPath();
        ctx.arc(x, y, 9, 0, 2 * Math.PI);
        ctx.fillStyle = `${meta.color}33`;
        ctx.fill();

        // Inner dot
        ctx.beginPath();
        ctx.arc(x, y, 4.5, 0, 2 * Math.PI);
        ctx.fillStyle = meta.color;
        ctx.shadowColor = meta.color;
        ctx.shadowBlur = 8;
        ctx.fill();
        ctx.shadowBlur = 0;

        // Index label
        ctx.font = "bold 9px monospace";
        ctx.fillStyle = "#fff";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(i), x, y);
      });
    };
    img.src = image;
  }, [image, landmarks]);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#fef3e5",
        color: "#371010",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 24px",
        gap: 24,
      }}
    >
      {/* Dev badge */}
      <div
        style={{
          padding: "3px 12px",
          borderRadius: 20,
          background: "rgba(251,191,36,0.1)",
          border: "1px solid rgba(251,191,36,0.35)",
          color: "#fbbf24",
          fontSize: 11,
          letterSpacing: 2,
        }}
      >
        DEV · FACE LANDMARK REVIEW
      </div>

      <div style={{ textAlign: "center" }}>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4 }}>
          Face Landmark Detection
        </h2>
        <p style={{ color: "#7a5c4a", fontSize: 13 }}>
          Completed in{" "}
          <span style={{ color: "#240703", fontFamily: "monospace" }}>
            {elapsedMs.toFixed(0)} ms
          </span>{" "}
          ·{" "}
          <span
            style={{
              color: hasRealLandmarks ? "#52b788" : "#f87171",
              fontFamily: "monospace",
            }}
          >
            {hasRealLandmarks ? "✓ landmarks detected" : "⚠ fallback defaults"}
          </span>
        </p>
      </div>

      <div
        style={{
          display: "flex",
          gap: 20,
          alignItems: "flex-start",
          flexWrap: "wrap",
          justifyContent: "center",
        }}
      >
        {/* Annotated face canvas */}
        <div>
          <p
            style={{
              color: "#a08060",
              fontSize: 11,
              letterSpacing: 2,
              marginBottom: 8,
              textAlign: "center",
            }}
          >
            CONTROL POINTS
          </p>
          <div
            style={{
              borderRadius: 12,
              overflow: "hidden",
              border: "1px solid rgba(55,16,16,0.15)",
              background: "#111",
            }}
          >
            <canvas ref={canvasRef} />
          </div>
          <p style={{ color: "#d4b896", fontSize: 10, marginTop: 6, textAlign: "center" }}>
            dashed box = face crop boundary
          </p>
        </div>

        {/* Legend table */}
        <div
          style={{
            background: "#fff6eb",
            border: "1px solid rgba(55,16,16,0.08)",
            borderRadius: 10,
            padding: "14px",
            minWidth: 220,
          }}
        >
          <p
            style={{
              color: "#a08060",
              fontSize: 10,
              letterSpacing: 2,
              marginBottom: 10,
            }}
          >
            INDEX → AXIS → COORDS
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {POINT_META.map((meta, i) => {
              const pt = landmarks.controlPoints[i];
              const isFallback = pt.x === 0.5 && pt.y === 0.5;
              return (
                <div
                  key={i}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    opacity: isFallback ? 0.4 : 1,
                  }}
                >
                  {/* Color dot */}
                  <div
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: "50%",
                      background: meta.color,
                      flexShrink: 0,
                      boxShadow: `0 0 6px ${meta.color}88`,
                    }}
                  />
                  {/* Index */}
                  <span
                    style={{
                      color: "#a08060",
                      fontSize: 10,
                      fontFamily: "monospace",
                      width: 14,
                    }}
                  >
                    {i}
                  </span>
                  {/* Label */}
                  <span style={{ color: "#371010", fontSize: 11, flex: 1 }}>
                    {meta.label}
                  </span>
                  {/* Coords */}
                  <span
                    style={{
                      color: isFallback ? "#a08060" : meta.color,
                      fontSize: 10,
                      fontFamily: "monospace",
                    }}
                  >
                    {pt.x.toFixed(2)},{pt.y.toFixed(2)}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Bounding box info */}
          <div
            style={{
              marginTop: 12,
              paddingTop: 10,
              borderTop: "1px solid rgba(255,255,255,0.06)",
              fontSize: 10,
              color: "#a08060",
              fontFamily: "monospace",
              lineHeight: 1.8,
            }}
          >
            <div>
              bbox x:{landmarks.boundingBox.x.toFixed(2)}{" "}
              y:{landmarks.boundingBox.y.toFixed(2)}
            </div>
            <div>
              w:{landmarks.boundingBox.w.toFixed(2)}{" "}
              h:{landmarks.boundingBox.h.toFixed(2)}
            </div>
            <div style={{ marginTop: 4 }}>
              {elapsedMs < 500 ? "🟢 Fast" : elapsedMs < 1500 ? "🟡 OK" : "🔴 Slow"}{" "}
              {elapsedMs.toFixed(0)} ms
            </div>
          </div>
        </div>
      </div>

      {/* Actions */}
      <div style={{ display: "flex", gap: 12, width: "100%", maxWidth: 400 }}>
        <button
          onClick={onRetake}
          style={{
            flex: 1,
            padding: "12px 20px",
            borderRadius: 10,
            background: "#fce2c1",
            border: "1px solid rgba(168,85,247,0.2)",
            color: "#371010",
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          <RotateCcw size={15} />
          Retake
        </button>
        <button
          onClick={onContinue}
          style={{
            flex: 2,
            padding: "12px 20px",
            borderRadius: 10,
            background: "#240703",
            border: "none",
            color: "#fff",
            fontSize: 14,
            cursor: "pointer",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
          }}
        >
          Continue to analysis
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
