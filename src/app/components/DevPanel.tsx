import { useState } from "react";
import { useNavigate, useLocation } from "react-router";
import { Terminal, X } from "lucide-react";

const DEV_ROUTES = [
  { to: "/dev/puppet", label: "Phase 1 · Puppet Warp", color: "#240703", badge: "BG" },
  { to: "/dev/rate",   label: "Phase 2 · AI + Rating",  color: "#4da6ff", badge: "AI" },
  { to: "/dev/validate", label: "Phase 3 · Validator", color: "#4ade80", badge: "VAL" },
];

export function DevPanel() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();
  const loc = useLocation();

  // Hide on dev pages — they have their own nav
  if (loc.pathname.startsWith("/dev")) return null;

  return (
    <div style={{ position: "fixed", bottom: 20, right: 20, zIndex: 200, display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 8 }}>

      {/* Expanded links */}
      {open && (
        <div
          style={{
            background: "#fff6eb",
            border: "1px solid rgba(55,16,16,0.15)",
            borderRadius: 10,
            padding: "10px 0",
            display: "flex",
            flexDirection: "column",
            minWidth: 200,
            boxShadow: "0 8px 32px rgba(0,0,0,0.6)",
          }}
        >
          <p style={{ color: "#240703", fontSize: 9, letterSpacing: 2, padding: "0 14px 8px", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
            WARPKIT DEV ROUTES
          </p>
          {DEV_ROUTES.map((r) => (
            <button
              key={r.to}
              onClick={() => { navigate(r.to); setOpen(false); }}
              style={{
                padding: "9px 14px",
                background: "none",
                border: "none",
                color: "#371010",
                fontSize: 12,
                cursor: "pointer",
                textAlign: "left",
                display: "flex",
                alignItems: "center",
                gap: 10,
                transition: "background 0.15s",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(55,16,16,0.04)")}
              onMouseLeave={(e) => (e.currentTarget.style.background = "none")}
            >
              <span style={{ width: 28, height: 16, borderRadius: 3, background: `${r.color}22`, border: `1px solid ${r.color}55`, color: r.color, fontSize: 8, display: "flex", alignItems: "center", justifyContent: "center", letterSpacing: 0.5, flexShrink: 0 }}>
                {r.badge}
              </span>
              {r.label}
            </button>
          ))}
        </div>
      )}

      {/* Toggle button */}
      <button
        onClick={() => setOpen((o) => !o)}
        style={{
          width: 36, height: 36, borderRadius: "50%",
          background: open ? "#1e1e35" : "#0d0d1f",
          border: "1px solid rgba(36,7,3,0.2)",
          color: "#240703",
          cursor: "pointer",
          display: "flex", alignItems: "center", justifyContent: "center",
          boxShadow: "0 4px 16px rgba(0,0,0,0.5)",
          transition: "all 0.15s",
        }}
        title="Dev routes"
      >
        {open ? <X size={15} /> : <Terminal size={15} />}
      </button>
    </div>
  );
}
