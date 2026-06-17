import { useNavigate } from "react-router";
import svgPaths from "../../imports/CreateFaceCvWebApp/svg-c3s4ut702l";
import imgLogo from "../../imports/CreateFaceCvWebApp/454e7d94a62d43179f7a5ca551c8fde32b4e4fc3.png";
import imgHero from "../../imports/image-6.png";
import imgEllipse from "../../imports/CreateFaceCvWebApp/55572cf277d8cd4cab448e2716d8afb9c84e7aa7.png";
import imgPortrait from "../../imports/CreateFaceCvWebApp/4c9b5d93771cf4339c4dd22330cc684565f44892.png";
import { ImageWithFallback } from "./figma/ImageWithFallback";

// ── Archetype ticker data ────────────────────────────────────────────────────
const ARCHETYPES = [
  { label: "⌨️ The Keyboard Warrior", color: "#00FF41", bg: "rgba(0,255,65,0.07)" },
  { label: "⭐ Main Character",        color: "#FFD700", bg: "rgba(255,215,0,0.07)" },
  { label: "🥒 The Cucumber",          color: "#52b788", bg: "rgba(82,183,136,0.07)" },
  { label: "🐺 The Sigma",             color: "#E94560", bg: "rgba(233,69,96,0.07)" },
  { label: "📱 Chronically Online",    color: "#a855f7", bg: "rgba(168,85,247,0.07)" },
  { label: "🎉 Unhinged Bestie",       color: "#FF69B4", bg: "rgba(255,105,180,0.07)" },
  { label: "🔥 Toxic Teammate",        color: "#FF4500", bg: "rgba(255,69,0,0.07)" },
  { label: "🖥️ The Office NPC",        color: "#9ca3af", bg: "rgba(156,163,175,0.07)" },
  { label: "👾 NPC Sidequest",         color: "#B0C4DE", bg: "rgba(176,196,222,0.07)" },
  { label: "💪 The Underdog Arc",      color: "#4169E1", bg: "rgba(65,105,225,0.07)" },
];

// ── Upload icon (from svg paths) ─────────────────────────────────────────────
function UploadIcon() {
  return (
    <svg fill="none" viewBox="0 0 20 20" width={20} height={20}>
      <path clipRule="evenodd" d={svgPaths.pf942a70} fill="white" fillRule="evenodd" />
      <path clipRule="evenodd" d={svgPaths.p3de9ee00} fill="white" fillRule="evenodd" />
      <path clipRule="evenodd" d={svgPaths.pbdf4440} fill="white" fillRule="evenodd" />
      <path clipRule="evenodd" d={svgPaths.p1fb905c0} fill="white" fillRule="evenodd" />
    </svg>
  );
}

// ── Scan icon ─────────────────────────────────────────────────────────────────
function ScanIcon() {
  return (
    <svg fill="none" viewBox="0 0 20 20" width={20} height={20}>
      <path clipRule="evenodd" d={svgPaths.pf942a70} fill="#240703" fillRule="evenodd" />
    </svg>
  );
}

// ── How It Works icons ────────────────────────────────────────────────────────
function CheckIcon() {
  return (
    <svg fill="none" viewBox="0 0 20 20" width={20} height={20}>
      <path clipRule="evenodd" d={svgPaths.p3a2fa580} fill="#240703" fillRule="evenodd" />
    </svg>
  );
}

function ShareIcon() {
  return (
    <svg fill="none" viewBox="0 0 20 20" width={20} height={20}>
      <path clipRule="evenodd" d={svgPaths.p245c2480} fill="#240703" fillRule="evenodd" />
      <path clipRule="evenodd" d={svgPaths.p1b9ecd80} fill="#240703" fillRule="evenodd" />
    </svg>
  );
}

function ChevronIcon() {
  return (
    <svg fill="none" viewBox="0 0 20 20" width={20} height={20} stroke="#FBBF24" strokeWidth={1.5}>
      <path d={svgPaths.p27318d00} stroke="#FBBF24" />
    </svg>
  );
}

export function LandingPage() {
  const navigate = useNavigate();

  return (
    <div style={{ background: "#fef3e5", minHeight: "100vh", fontFamily: "'Inter', system-ui, sans-serif", color: "#371010", overflowX: "hidden" }}>

      {/* ── Navigation ──────────────────────────────────────────────── */}
      <nav style={{ background: "#fef3e5", borderBottom: "1px solid rgba(55,16,16,0.08)", padding: "16px clamp(24px, 8vw, 174px)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <ImageWithFallback src={imgLogo} alt="Mugshot CV logo" style={{ width: 40, height: 40, borderRadius: 8, objectFit: "cover" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            <div style={{ fontFamily: "'Piazzolla', serif", fontWeight: 600, fontSize: 18, color: "#240703", lineHeight: 1 }}>Mugshot CV</div>
            <div style={{ fontSize: 11, color: "#7a5c4a", letterSpacing: 1 }}>Certified by Nobody</div>
          </div>
        </div>
        <button
          onClick={() => navigate("/scan")}
          style={{ padding: "10px 20px", borderRadius: 10, background: "#240703", color: "#fff", fontSize: 13, border: "none", cursor: "pointer", fontFamily: "'Inter', sans-serif", fontWeight: 500 }}
        >
          Get analysed
        </button>
      </nav>

      {/* ── Hero ─────────────────────────────────────────────────────── */}
      <section style={{ padding: "80px clamp(24px, 8vw, 174px) 60px", display: "grid", gridTemplateColumns: "1fr 1fr", gap: 48, alignItems: "center", maxWidth: 1400, margin: "0 auto" }}>

        {/* Left: copy */}
        <div>
          {/* Badge */}
          <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 14px", borderRadius: 20, background: "#fce2c1", border: "1px solid #f9d6a7", marginBottom: 28 }}>
            <span style={{ fontSize: 11, color: "#7a5c4a", letterSpacing: 1.5, fontFamily: "'Inter', sans-serif" }}>AI PHYSIOGNOMY · BIOMETRIC ANALYSIS</span>
          </div>

          {/* Headline */}
          <h1 style={{ fontFamily: "'Piazzolla', serif", fontWeight: 600, fontSize: "clamp(40px, 6vw, 76px)", lineHeight: 1.05, letterSpacing: "-2px", color: "#240703", marginBottom: 20 }}>
            Upload a selfie.<br />Receive allegations.
          </h1>

          {/* Subheading */}
          <p style={{ fontFamily: "'Piazzolla', serif", fontStyle: "italic", fontSize: 18, color: "#371010", marginBottom: 8, lineHeight: 1.5 }}>
            Your face. Your archetype. Your problem.
          </p>
          <p style={{ fontSize: 15, color: "#7a5c4a", lineHeight: 1.65, maxWidth: 420, marginBottom: 36 }}>
            AI face reading. Ancient methods. Suspicious accuracy.
          </p>

          {/* CTA */}
          <button
            onClick={() => navigate("/scan")}
            style={{ display: "inline-flex", alignItems: "center", gap: 10, padding: "16px 36px", borderRadius: 12, background: "#240703", color: "#fff", fontSize: 15, border: "none", cursor: "pointer", fontFamily: "'Inter', sans-serif", fontWeight: 500, boxShadow: "0 4px 20px rgba(36,7,3,0.25)", transition: "transform 0.15s, box-shadow 0.15s" }}
            onMouseEnter={(e) => { e.currentTarget.style.transform = "translateY(-1px)"; e.currentTarget.style.boxShadow = "0 6px 24px rgba(36,7,3,0.35)"; }}
            onMouseLeave={(e) => { e.currentTarget.style.transform = "none"; e.currentTarget.style.boxShadow = "0 4px 20px rgba(36,7,3,0.25)"; }}
          >
            <UploadIcon />
            Upload / Take a selfie
          </button>

          {/* Privacy note */}
          <p style={{ fontSize: 11, color: "#a08060", lineHeight: 1.6, maxWidth: 380, marginTop: 14 }}>
            Your selfie stays private by default. We only use it to generate your report — nothing is posted, stored, or shared unless you choose to share it.
          </p>
        </div>

        {/* Right: portrait photo with floating labels */}
        <div style={{ display: "flex", justifyContent: "center" }}>
          <ImageWithFallback
            src={imgHero}
            alt="Mugshot CV hero — portrait with personality labels and radar chart"
            style={{ width: "min(480px, 100%)", height: "auto", display: "block" }}
          />
        </div>
      </section>

      {/* ── Archetype ticker ─────────────────────────────────────────── */}
      <div style={{ background: "#ebd9c1", borderTop: "1px solid rgba(55,16,16,0.08)", borderBottom: "1px solid rgba(55,16,16,0.08)", padding: "14px 0", overflow: "hidden" }}>
        <div style={{ display: "flex", gap: 10, animation: "ticker 28s linear infinite", width: "max-content" }}>
          {[...ARCHETYPES, ...ARCHETYPES].map((a, i) => (
            <div
              key={i}
              style={{ display: "inline-flex", alignItems: "center", gap: 7, padding: "6px 14px", borderRadius: 20, background: "#fff6eb", border: "1px solid rgba(55,16,16,0.18)", whiteSpace: "nowrap" }}
            >
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: a.color, flexShrink: 0, display: "inline-block" }} />
              <span style={{ fontSize: 12, color: "#371010", fontFamily: "'Inter', sans-serif", fontWeight: 500 }}>{a.label}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── How it works ─────────────────────────────────────────────── */}
      <section style={{ padding: "80px clamp(24px, 8vw, 174px)", maxWidth: 1400, margin: "0 auto" }}>
        <p style={{ fontFamily: "'Piazzolla', serif", fontWeight: 600, fontSize: 34, color: "#240703", marginBottom: 40, textAlign: "center" }}>
          How it works
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 20 }}>
          {[
            {
              n: "01",
              emoji: "📷",
              title: "Scan your face",
              desc: "Take a selfie or upload a photo. We analyze, not store.",
            },
            {
              n: "02",
              emoji: "🔍",
              title: "AI reads your features",
              desc: "AI assigns you an archetype with ruthless accuracy.",
            },
            {
              n: "03",
              emoji: "↗",
              title: "Share the chaos",
              desc: "Get your face-warped radar chart CV and send it to your enemies.",
            },
          ].map((step) => (
            <div
              key={step.n}
              style={{ background: "#fff6eb", border: "1px solid rgba(55,16,16,0.1)", borderRadius: 16, padding: 24 }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
                <div style={{ width: 40, height: 40, borderRadius: 10, background: "#fce2c1", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>
                  {step.emoji}
                </div>
                <span style={{ fontFamily: "'Piazzolla', serif", fontSize: 28, fontWeight: 600, color: "#e8d5bf" }}>{step.n}</span>
              </div>
              <p style={{ fontFamily: "'Piazzolla', serif", fontWeight: 500, fontSize: 16, color: "#240703", marginBottom: 8 }}>{step.title}</p>
              <p style={{ fontSize: 13, color: "#7a5c4a", lineHeight: 1.55 }}>{step.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────────────── */}
      <footer style={{ borderTop: "1px solid rgba(55,16,16,0.08)", padding: "24px clamp(24px, 8vw, 174px)", display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 12 }}>
        <span style={{ fontFamily: "'Piazzolla', serif", fontStyle: "italic", fontSize: 13, color: "#7a5c4a" }}>
          Mugshot CV · Certified by Nobody
        </span>
        <span style={{ fontSize: 11, color: "#a08060" }}>
          powered by ai × ancient face reading · for entertainment purposes only. probably.
        </span>
      </footer>


      <style>{`
        @keyframes ticker {
          from { transform: translateX(0); }
          to   { transform: translateX(-50%); }
        }
      `}</style>
    </div>
  );
}
