import { useEffect, useState } from "react";
import { onBgRemovalProgress, getBgRemovalStatus } from "../../lib/removeBackground";

export function ModelReadinessBar() {
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState("Initializing AI model");
  const [done, setDone] = useState(() => getBgRemovalStatus() === "ready");
  const [visible, setVisible] = useState(() => getBgRemovalStatus() !== "ready");

  useEffect(() => {
    if (done) return;

    const unsub = onBgRemovalProgress((pct, stageLabel) => {
      setProgress(pct);
      if (stageLabel) setStage(stageLabel);
      if (pct >= 100) {
        setDone(true);
        // Fade out after a moment
        setTimeout(() => setVisible(false), 1200);
      }
    });

    return unsub;
  }, [done]);

  if (!visible) return null;

  return (
    <div
      style={{
        position: "fixed",
        bottom: 24,
        left: "50%",
        transform: "translateX(-50%)",
        zIndex: 50,
        width: "min(380px, calc(100vw - 48px))",
        background: "#fff6eb",
        border: "1px solid rgba(55,16,16,0.15)",
        borderRadius: 12,
        padding: "14px 18px",
        boxShadow: "0 8px 32px rgba(0,0,0,0.5)",
        transition: "opacity 0.5s ease",
        opacity: done ? 0 : 1,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8, alignItems: "center" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          {/* Pulsing dot */}
          <span
            style={{
              width: 7,
              height: 7,
              borderRadius: "50%",
              background: "#240703",
              display: "inline-block",
              animation: "pulse-dot 1.2s ease-in-out infinite",
            }}
          />
          <span style={{ color: "#371010", fontSize: 12 }}>{stage}</span>
        </div>
        <span style={{ color: "#240703", fontSize: 12, fontFamily: "monospace" }}>
          {progress}%
        </span>
      </div>

      {/* Progress bar */}
      <div
        style={{
          height: 3,
          borderRadius: 2,
          background: "rgba(55,16,16,0.08)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            height: "100%",
            width: `${progress}%`,
            background: "linear-gradient(90deg, #240703, #a0522d)",
            borderRadius: 2,
            transition: "width 0.3s ease",
            boxShadow: "0 0 8px #24070366",
          }}
        />
      </div>

      <p style={{ color: "#a08060", fontSize: 11, marginTop: 8 }}>
        One-time download · cached after this ·{" "}
        <span style={{ color: "#7a5c4a" }}>background removal AI</span>
      </p>

      <style>{`
        @keyframes pulse-dot {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.4; transform: scale(0.7); }
        }
      `}</style>
    </div>
  );
}
