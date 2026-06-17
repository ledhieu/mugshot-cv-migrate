import { useRef } from "react";
import { FaceAnalysis, ARCHETYPES } from "../../lib/archetypes";
import { RadarFaceChart } from "./RadarFaceChart";
import { ShareButton } from "./ShareButton";

interface CVCardProps {
  analysis: FaceAnalysis;
  imageBase64: string;
  shareId?: string;
}

export function CVCard({ analysis, imageBase64, shareId }: CVCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const theme = ARCHETYPES[analysis.archetype];
  const { palette, fontPair } = theme;
  const isLight = analysis.archetype === "cucumber";

  return (
    <div
      ref={cardRef}
      style={{
        background: palette.bg,
        fontFamily: `'${fontPair.body}', sans-serif`,
        color: palette.text,
        minHeight: "100vh",
        width: "100%",
      }}
    >
      {/* Header bar */}
      <div
        style={{
          borderBottom: `1px solid ${palette.primary}33`,
          padding: "12px 24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <span style={{ color: palette.primary, fontSize: 11, letterSpacing: 3, opacity: 0.7 }}>
          MUGSHOT CV
        </span>
        <span style={{ color: palette.muted, fontSize: 11 }}>
          PERSONALITY ANALYSIS REPORT
        </span>
      </div>

      <div className="max-w-2xl mx-auto px-6 py-8 flex flex-col gap-8">

        {/* Archetype title block */}
        <div className="text-center">
          <div style={{ fontSize: 48, lineHeight: 1, marginBottom: 12 }}>{theme.emoji}</div>

          {/* Cultural aesthetic badge */}
          <div style={{ marginBottom: 14, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
            <span
              style={{
                display: "inline-block",
                padding: "3px 12px",
                borderRadius: 3,
                border: `1px solid ${palette.primary}55`,
                color: palette.primary,
                fontSize: 10,
                letterSpacing: 3,
                fontFamily: "monospace",
                opacity: 0.8,
              }}
            >
              {theme.aesthetic.name.toUpperCase()}
            </span>
            <p
              style={{
                color: palette.muted,
                fontSize: 12,
                lineHeight: 1.5,
                whiteSpace: "pre-line",
                fontStyle: "italic",
                maxWidth: 260,
                margin: "0 auto",
              }}
            >
              {theme.aesthetic.tagline}
            </p>
          </div>

          <h1
            style={{
              fontFamily: `'${fontPair.display}', sans-serif`,
              color: palette.primary,
              fontSize: "clamp(28px, 8vw, 52px)",
              lineHeight: 1.1,
              letterSpacing: analysis.archetype === "keyboard_warrior" ? 2 : 0,
              textTransform: analysis.archetype === "toxic_teammate" || analysis.archetype === "sigma" ? "uppercase" : "none",
              textShadow: `0 0 30px ${palette.primary}66`,
              marginBottom: 6,
            }}
          >
            {analysis.title}
          </h1>
          <p style={{ color: palette.muted, fontSize: 11, letterSpacing: 2 }}>
            FACE ANALYSIS REPORT
          </p>
        </div>

        {/* Radar chart */}
        <div className="flex justify-center">
          <div style={{ position: "relative" }}>
            <RadarFaceChart
              scores={analysis.scores}
              faceLandmarks={analysis.faceLandmarks}
              imageBase64={imageBase64}
              primaryColor={palette.primary}
              size={340}
            />
          </div>
        </div>

        {/* Bio */}
        <div
          style={{
            borderLeft: `3px solid ${palette.primary}`,
            paddingLeft: 16,
          }}
        >
          <p
            style={{
              color: isLight ? "#1b4332" : palette.text,
              fontSize: 15,
              lineHeight: 1.7,
              opacity: 0.9,
            }}
          >
            {analysis.bio}
          </p>
        </div>

        {/* Detected features */}
        <div>
          <p style={{ color: palette.muted, fontSize: 11, letterSpacing: 2, marginBottom: 8 }}>
            DETECTED FEATURES
          </p>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
            {analysis.detectedFeatures.map((f) => (
              <span
                key={f}
                style={{
                  padding: "4px 10px",
                  borderRadius: 4,
                  border: `1px solid ${palette.primary}44`,
                  color: palette.primary,
                  fontSize: 11,
                  letterSpacing: 1,
                  background: `${palette.primary}11`,
                }}
              >
                {f}
              </span>
            ))}
          </div>
        </div>

        {/* Strengths & Weaknesses */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          <div>
            <p style={{ color: palette.muted, fontSize: 11, letterSpacing: 2, marginBottom: 10 }}>
              ✅ STRENGTHS
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {analysis.strengths.map((s, i) => (
                <div
                  key={i}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: `${palette.primary}18`,
                    border: `1px solid ${palette.primary}30`,
                    fontSize: 13,
                    color: isLight ? "#1b4332" : palette.text,
                    lineHeight: 1.4,
                  }}
                >
                  {s}
                </div>
              ))}
            </div>
          </div>

          <div>
            <p style={{ color: palette.muted, fontSize: 11, letterSpacing: 2, marginBottom: 10 }}>
              ⚠️ WEAKNESSES
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {analysis.weaknesses.map((w, i) => (
                <div
                  key={i}
                  style={{
                    padding: "10px 14px",
                    borderRadius: 8,
                    background: `${palette.secondary}`,
                    border: `1px solid ${palette.muted}30`,
                    fontSize: 13,
                    color: palette.muted,
                    lineHeight: 1.4,
                  }}
                >
                  {w}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Score bars */}
        <div>
          <p style={{ color: palette.muted, fontSize: 11, letterSpacing: 2, marginBottom: 12 }}>
            STAT BREAKDOWN
          </p>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            {(Object.entries(analysis.scores) as [string, number][]).map(([key, val]) => {
              const labels: Record<string, string> = {
                charisma: "Charisma",
                mainCharacterEnergy: "Main Character Energy",
                toxicityLevel: "Toxicity Level",
                sigmaGrindset: "Sigma Grindset",
                socialBattery: "Social Battery",
                npcVibes: "NPC Vibes",
                rizzLevel: "Rizz",
                delusionLevel: "Delusion Level",
                unhingedEnergy: "Unhinged Energy",
                comebackEra: "Comeback Era",
              };
              return (
                <div key={key}>
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ fontSize: 11, color: palette.muted, letterSpacing: 1 }}>
                      {labels[key]?.toUpperCase()}
                    </span>
                    <span style={{ fontSize: 11, color: palette.primary }}>{val}</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: `${palette.primary}22`, overflow: "hidden" }}>
                    <div
                      style={{
                        height: "100%",
                        width: `${val}%`,
                        background: palette.primary,
                        borderRadius: 2,
                        boxShadow: `0 0 8px ${palette.primary}88`,
                        transition: "width 1s ease",
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Share */}
        {shareId && (
          <div className="flex flex-col items-center gap-4 pt-4">
            <ShareButton shareId={shareId} archetypeTitle={analysis.title} primaryColor={palette.primary} />
          </div>
        )}

        {/* Footer */}
        <div style={{ textAlign: "center", paddingTop: 16, borderTop: `1px solid ${palette.primary}22` }}>
          <p style={{ color: palette.muted, fontSize: 12, fontStyle: "italic", marginBottom: 6 }}>
            "{theme.aesthetic.philosophy}"
          </p>
          <p style={{ color: `${palette.muted}66`, fontSize: 10 }}>
            ai × ancient face reading · for entertainment purposes only. probably.
          </p>
        </div>
      </div>
    </div>
  );
}
