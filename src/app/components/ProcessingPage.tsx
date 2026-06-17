import { useEffect, useState } from "react";

const LOADING_QUIPS = [
  "Reading your aura...",
  "Consulting ancient face reading masters...",
  "Analyzing jawline dominance...",
  "Calculating toxicity levels...",
  "Cross-referencing with 3000 years of face science...",
  "Judging you (academically)...",
  "Determining main character probability...",
  "Checking NPC vibes...",
  "Running sigma test...",
  "Almost done roasting you...",
];

interface ProcessingPageProps {
  message?: string;
}

export function ProcessingPage({ message }: ProcessingPageProps) {
  const [quipIndex, setQuipIndex] = useState(0);

  useEffect(() => {
    const interval = setInterval(() => {
      setQuipIndex((i) => (i + 1) % LOADING_QUIPS.length);
    }, 1400);
    return () => clearInterval(interval);
  }, []);

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#fef3e5",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 32,
        padding: 24,
        fontFamily: "'Inter', system-ui, sans-serif",
      }}
    >
      {/* Animated radar rings */}
      <div style={{ position: "relative", width: 160, height: 160 }}>
        {[1, 2, 3].map((ring) => (
          <div
            key={ring}
            style={{
              position: "absolute",
              inset: `${ring * 16}px`,
              borderRadius: "50%",
              border: "1px solid rgba(36,7,3,0.2)",
              animation: `ping ${1 + ring * 0.3}s ease-out infinite`,
              animationDelay: `${ring * 0.2}s`,
            }}
          />
        ))}
        <div
          style={{
            position: "absolute",
            inset: "50%",
            transform: "translate(-50%,-50%)",
            width: 48,
            height: 48,
            borderRadius: "50%",
            background: "#fce2c1",
            border: "2px solid #240703",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            fontSize: 20,
          }}
        >
          👁️
        </div>
      </div>

      <div style={{ textAlign: "center" }}>
        <p style={{ fontFamily: "'Piazzolla', serif", fontSize: 18, color: "#240703", marginBottom: 8 }}>
          {message || LOADING_QUIPS[quipIndex]}
        </p>
        <p style={{ color: "#7a5c4a", fontSize: 13 }}>
          {LOADING_QUIPS[quipIndex]}
        </p>
      </div>

      {/* Progress dots */}
      <div style={{ display: "flex", gap: 6 }}>
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            style={{
              width: 6,
              height: 6,
              borderRadius: "50%",
              background: "#240703",
              animation: `bounce 1.2s ease-in-out infinite`,
              animationDelay: `${i * 0.2}s`,
            }}
          />
        ))}
      </div>

      <style>{`
        @keyframes ping {
          0% { opacity: 1; transform: scale(1); }
          75%, 100% { opacity: 0; transform: scale(1.5); }
        }
        @keyframes bounce {
          0%, 80%, 100% { transform: translateY(0); opacity: 0.3; }
          40% { transform: translateY(-8px); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
