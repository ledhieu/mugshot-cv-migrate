import { useNavigate } from "react-router";
import { NonFaceAnalysis } from "../../lib/analyzeface";
import { ShareButton } from "./ShareButton";
import { ImageWithFallback } from "./figma/ImageWithFallback";

interface NonFaceCardProps {
  analysis: NonFaceAnalysis;
  shareId?: string;
}

export function NonFaceCard({ analysis, shareId }: NonFaceCardProps) {
  const navigate = useNavigate();

  return (
    <div
      style={{
        minHeight: "100vh",
        background: "#fef3e5",
        fontFamily: "'Inter', system-ui, sans-serif",
        color: "#371010",
      }}
    >
      {/* Header */}
      <div style={{ padding: "14px 24px", borderBottom: "1px solid rgba(55,16,16,0.08)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <span style={{ fontFamily: "'Piazzolla', serif", fontWeight: 600, fontSize: 16, color: "#240703" }}>
          Mugshot CV
        </span>
        <span style={{ fontSize: 11, color: "#a08060", letterSpacing: 1 }}>
          FACE ANALYSIS REPORT
        </span>
      </div>

      <div style={{ maxWidth: 560, margin: "0 auto", padding: "48px 24px 64px" }}>

        {/* Upload type badge */}
        <div style={{ marginBottom: 24 }}>
          <span style={{ fontSize: 11, color: "#a08060", letterSpacing: 2, textTransform: "uppercase" }}>
            uploaded: {analysis.uploadType}
          </span>
        </div>

        {/* The image — displayed as-is */}
        <div style={{ borderRadius: 12, overflow: "hidden", border: "1px solid rgba(55,16,16,0.12)", marginBottom: 36, background: "#fff6eb" }}>
          <ImageWithFallback
            src={analysis.imageBase64}
            alt={`Your upload: ${analysis.uploadType}`}
            style={{ width: "100%", maxHeight: 400, objectFit: "cover", display: "block" }}
          />
        </div>

        {/* Fake title — big serif */}
        <h1
          style={{
            fontFamily: "'Piazzolla', serif",
            fontWeight: 600,
            fontSize: "clamp(32px, 8vw, 54px)",
            lineHeight: 1.05,
            letterSpacing: "-1px",
            color: "#240703",
            marginBottom: 28,
          }}
        >
          {analysis.fakeTitle}
        </h1>

        {/* 3 roast lines — one per paragraph, no bullet points */}
        <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 48 }}>
          {analysis.roastLines.map((line, i) => (
            <p
              key={i}
              style={{
                fontFamily: "'Piazzolla', serif",
                fontStyle: i === 1 ? "italic" : "normal",
                fontSize: 18,
                color: i === 0 ? "#240703" : "#7a5c4a",
                lineHeight: 1.4,
              }}
            >
              {line}
            </p>
          ))}
        </div>

        {/* Divider */}
        <div style={{ width: 40, height: 1, background: "rgba(55,16,16,0.2)", marginBottom: 36 }} />

        {/* Actions */}
        <div style={{ display: "flex", flexDirection: "column", gap: 12, alignItems: "flex-start" }}>
          <button
            onClick={() => navigate("/scan")}
            style={{
              padding: "14px 28px",
              borderRadius: 10,
              background: "#240703",
              color: "#fff",
              fontSize: 14,
              border: "none",
              cursor: "pointer",
              fontFamily: "'Inter', sans-serif",
              fontWeight: 500,
              display: "flex",
              alignItems: "center",
              gap: 8,
            }}
          >
            Try again with your face →
          </button>

          {shareId && (
            <ShareButton
              shareId={shareId}
              archetypeTitle={analysis.fakeTitle}
              primaryColor="#240703"
            />
          )}
        </div>

        {/* Footer */}
        <p style={{ marginTop: 48, fontSize: 11, color: "#c4a882", fontStyle: "italic" }}>
          ai × ancient face reading · for entertainment purposes only. probably.
        </p>
      </div>
    </div>
  );
}
