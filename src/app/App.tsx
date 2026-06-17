import { useEffect } from "react";
import {
  BrowserRouter,
  Routes,
  Route,
  Link,
  useLocation,
} from "react-router";
import { LandingPage } from "./components/LandingPage";
import { DevPanel } from "./components/DevPanel";
import { ScanPage } from "./components/ScanPage";
import { ResultsPage } from "./components/ResultsPage";
import { PuppetWarpTool } from "./components/dev/PuppetWarpTool";
import { WarpRatingTool } from "./components/dev/WarpRatingTool";
import { WarpValidatorGrid } from "./components/dev/WarpValidatorGrid";

function DevNav() {
  const loc = useLocation();
  if (!loc.pathname.startsWith("/dev")) return null;

  const links = [
    {
      to: "/dev/puppet",
      label: "Phase 1 · Puppet Warp",
      color: "#fbbf24",
    },
    {
      to: "/dev/rate",
      label: "Phase 2 · AI + Rating",
      color: "#4da6ff",
    },
    {
      to: "/dev/validate",
      label: "Phase 3 · Validator",
      color: "#4ade80",
    },
  ];

  return (
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        right: 0,
        zIndex: 100,
        background: "#0a0a14",
        borderBottom: "1px solid rgba(168,85,247,0.2)",
        padding: "0 16px",
        display: "flex",
        alignItems: "center",
        height: 40,
        gap: 8,
      }}
    >
      <Link
        to="/"
        style={{
          color: "#555577",
          fontSize: 11,
          textDecoration: "none",
          marginRight: 8,
        }}
      >
        ← app
      </Link>
      <span style={{ color: "#222235", fontSize: 11 }}>|</span>
      {links.map((l) => (
        <Link
          key={l.to}
          to={l.to}
          style={{
            color: loc.pathname === l.to ? l.color : "#555577",
            fontSize: 11,
            textDecoration: "none",
            padding: "4px 10px",
            borderRadius: 6,
            background:
              loc.pathname === l.to
                ? `${l.color}15`
                : "transparent",
            border:
              loc.pathname === l.to
                ? `1px solid ${l.color}40`
                : "1px solid transparent",
          }}
        >
          {l.label}
        </Link>
      ))}
    </div>
  );
}

function DevWrapper({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div style={{ paddingTop: 40 }}>
      <DevNav />
      {children}
    </div>
  );
}

export default function App() {
  // No eager preload — model loads lazily when user hits /scan.
  // The old eager preload caused main-thread WASM compilation freeze on startup.

  return (
    <BrowserRouter>
      <DevPanel />
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/scan" element={<ScanPage />} />
        <Route path="/results/:id" element={<ResultsPage />} />
        <Route
          path="/dev/puppet"
          element={
            <DevWrapper>
              <PuppetWarpTool />
            </DevWrapper>
          }
        />
        <Route
          path="/dev/rate"
          element={
            <DevWrapper>
              <WarpRatingTool />
            </DevWrapper>
          }
        />
        <Route
          path="/dev/validate"
          element={
            <DevWrapper>
              <WarpValidatorGrid />
            </DevWrapper>
          }
        />
      </Routes>
    </BrowserRouter>
  );
}