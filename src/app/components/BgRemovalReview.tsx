import { RotateCcw, ArrowRight } from "lucide-react";

interface BgRemovalReviewProps {
  original: string;
  removed: string;
  elapsedMs: number;
  onContinue: (image: string) => void;
  onRetake: () => void;
}

export function BgRemovalReview({
  original,
  removed,
  elapsedMs,
  onContinue,
  onRetake,
}: BgRemovalReviewProps) {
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
        gap: 28,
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
        DEV · BG REMOVAL REVIEW
      </div>

      <div>
        <h2 style={{ fontSize: 20, fontWeight: 700, textAlign: "center", marginBottom: 4 }}>
          Background Removal Result
        </h2>
        <p style={{ color: "#7a5c4a", fontSize: 13, textAlign: "center" }}>
          Completed in{" "}
          <span style={{ color: "#240703", fontFamily: "monospace" }}>
            {elapsedMs.toFixed(0)} ms
          </span>{" "}
          · model: medium · postProcessMask: true
        </p>
      </div>

      {/* Side-by-side comparison */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 16,
          width: "100%",
          maxWidth: 640,
        }}
      >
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
            ORIGINAL
          </p>
          <img
            src={original}
            alt="Original"
            style={{
              width: "100%",
              aspectRatio: "1",
              objectFit: "cover",
              borderRadius: 12,
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          />
        </div>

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
            BACKGROUND REMOVED
          </p>
          {/* Checkerboard background to make transparency visible */}
          <div
            style={{
              width: "100%",
              aspectRatio: "1",
              borderRadius: 12,
              border: "1px solid rgba(55,16,16,0.15)",
              overflow: "hidden",
              backgroundImage:
                "linear-gradient(45deg, #1a1a2e 25%, transparent 25%)," +
                "linear-gradient(-45deg, #1a1a2e 25%, transparent 25%)," +
                "linear-gradient(45deg, transparent 75%, #1a1a2e 75%)," +
                "linear-gradient(-45deg, transparent 75%, #1a1a2e 75%)",
              backgroundSize: "16px 16px",
              backgroundPosition: "0 0, 0 8px, 8px -8px, -8px 0px",
            }}
          >
            <img
              src={removed}
              alt="Background removed"
              style={{ width: "100%", height: "100%", objectFit: "contain" }}
            />
          </div>
        </div>
      </div>

      {/* Quality checklist */}
      <div
        style={{
          width: "100%",
          maxWidth: 640,
          padding: "14px 18px",
          borderRadius: 10,
          background: "#fff6eb",
          border: "1px solid rgba(55,16,16,0.08)",
          fontSize: 12,
          color: "#7a5c4a",
          lineHeight: 1.8,
        }}
      >
        <p style={{ color: "#371010", marginBottom: 6, fontSize: 13 }}>
          Benchmarks to check:
        </p>
        <p>· Hair fringe — clean or jagged?</p>
        <p>· Ear edges — preserved or clipped?</p>
        <p>· Skin boundary — smooth or rough?</p>
        <p>· Neck cutoff — too much or too little?</p>
        <p style={{ marginTop: 8, color: "#a08060" }}>
          Inference: {elapsedMs.toFixed(0)} ms &nbsp;|&nbsp;
          {elapsedMs < 1000
            ? "🟢 Fast"
            : elapsedMs < 2500
            ? "🟡 Acceptable"
            : "🔴 Slow"}
        </p>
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
          onClick={() => onContinue(removed)}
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
          Looks good — continue
          <ArrowRight size={15} />
        </button>
      </div>
    </div>
  );
}
