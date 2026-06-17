import { useEffect, useRef } from "react";
import { AnalysisScores, FaceLandmarks, SCORE_LABELS } from "../../lib/archetypes";
import { BoundaryPins } from "../../lib/warpEngine";

interface RadarFaceChartProps {
  scores: AnalysisScores;
  faceLandmarks: FaceLandmarks;
  imageBase64: string;
  primaryColor: string;
  size?: number;
}

// 10 axes = decagon
const AXES = [
  "charisma",
  "mainCharacterEnergy",
  "toxicityLevel",
  "sigmaGrindset",
  "socialBattery",
  "npcVibes",
  "rizzLevel",
  "delusionLevel",
  "unhingedEnergy",
  "comebackEra",
] as const;

const NUM_AXES = AXES.length; // 10
const RENDER_RINGS = 3;       // fewer rings = larger, more visible facets

function polarToCart(cx: number, cy: number, r: number, angle: number) {
  return { x: cx + r * Math.cos(angle), y: cy + r * Math.sin(angle) };
}

function getAngles(): number[] {
  return Array.from({ length: NUM_AXES }, (_, i) =>
    (i * 2 * Math.PI) / NUM_AXES - Math.PI / 2
  );
}

function solveAffine(
  p0: { x: number; y: number }, p1: { x: number; y: number }, p2: { x: number; y: number },
  q0: { x: number; y: number }, q1: { x: number; y: number }, q2: { x: number; y: number }
): [number, number, number, number, number, number] {
  const dx1 = p1.x - p0.x, dx2 = p2.x - p0.x;
  const dy1 = p1.y - p0.y, dy2 = p2.y - p0.y;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-10) return [1, 0, 0, 1, 0, 0];
  const dqx1 = q1.x - q0.x, dqx2 = q2.x - q0.x;
  const dqy1 = q1.y - q0.y, dqy2 = q2.y - q0.y;
  const a = (dqx1 * dy2 - dqx2 * dy1) / det;
  const c = (dqx2 * dx1 - dqx1 * dx2) / det;
  const b = (dqy1 * dy2 - dqy2 * dy1) / det;
  const d = (dqy2 * dx1 - dqy1 * dx2) / det;
  return [a, b, c, d, q0.x - a * p0.x - c * p0.y, q0.y - b * p0.x - d * p0.y];
}

function cross2D(ax: number, ay: number, bx: number, by: number, cx: number, cy: number): number {
  return (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
}

function dot3(ax: number, ay: number, az: number, bx: number, by: number, bz: number): number {
  return ax * bx + ay * by + az * bz;
}

function normalize3(x: number, y: number, z: number): [number, number, number] {
  const len = Math.sqrt(x * x + y * y + z * z) || 1;
  return [x / len, y / len, z / len];
}

function fillTriangle(
  ctx: CanvasRenderingContext2D,
  p0: { x: number; y: number },
  p1: { x: number; y: number },
  p2: { x: number; y: number },
  color: string
) {
  ctx.beginPath();
  ctx.moveTo(p0.x, p0.y);
  ctx.lineTo(p1.x, p1.y);
  ctx.lineTo(p2.x, p2.y);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

export function RadarFaceChart({
  scores,
  faceLandmarks,
  imageBase64,
  primaryColor,
  size = 400,
}: RadarFaceChartProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = `${size}px`;
    canvas.style.height = `${size}px`;
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const maxR = size * 0.37;
    const angles = getAngles();
    const scoreVals = AXES.map((k) => scores[k] / 100);

    // Control points from MediaPipe (normalized [0..1] in image space)
    const cp = faceLandmarks.controlPoints;
    // Fallback: evenly-spaced radial points if MediaPipe didn't run
    const hasCP = cp && cp.length === NUM_AXES;

    // Score-driven dest radius per ring/axis.
    // Outer ring ALWAYS reaches maxR (polygon boundary) so the face fills edge-to-edge.
    // Score controls the curvature of inner rings — high score = more aggressive inner pull.
    function warpRadius(ringNorm: number, axisIdx: number): number {
      const score = scoreVals[axisIdx];
      const innerR = maxR * 0.35 * (0.5 + score * 0.5);
      const outerR = maxR; // always fill to polygon edge
      return lerp(innerR, outerR, ringNorm);
    }

    // Dest (canvas) vertex
    function destVertex(ring: number, sector: number): { x: number; y: number; z: number } {
      const ringNorm = ring / RENDER_RINGS;
      const r = warpRadius(ringNorm, sector);
      const pt = polarToCart(cx, cy, r, angles[sector]);
      const z = (1 - ringNorm) * (1 - ringNorm) * scoreVals[sector] * 140 + ringNorm * 5;
      return { x: pt.x, y: pt.y, z };
    }

    const centerDest = { x: cx, y: cy, z: 60 };

    const img = new Image();
    img.onload = () => {
      ctx.clearRect(0, 0, size, size);

      const iW = img.width;
      const iH = img.height;

      // Face center in image coords (slightly above center for faces)
      const fCx = iW * 0.5;
      const fCy = iH * 0.42;
      const centerSrc = { x: fCx, y: fCy };

      // UV source for each axis tip: use MediaPipe control point if available,
      // else fall back to polar radial point
      function axisUV(sector: number): { x: number; y: number } {
        if (hasCP) {
          return { x: cp[sector].x * iW, y: cp[sector].y * iH };
        }
        const faceR = Math.min(iW, iH) * 0.52;
        return polarToCart(fCx, fCy, faceR, angles[sector]);
      }

      // UV source at a given ring: lerp from face center → axis UV tip
      function srcVertex(ring: number, sector: number): { x: number; y: number } {
        const ringNorm = ring / RENDER_RINGS;
        const tip = axisUV(sector);
        return {
          x: lerp(fCx, tip.x, ringNorm),
          y: lerp(fCy, tip.y, ringNorm),
        };
      }

      // Light directions
      const [Lx, Ly, Lz] = normalize3(-0.6, -0.65, 0.45); // steeper side angle for harder creases
      const [Fx, Fy, Fz] = normalize3(0.3, 0.2, 0.8);

      function drawFacetTri(
        d0: { x: number; y: number; z: number },
        d1: { x: number; y: number; z: number },
        d2: { x: number; y: number; z: number },
        s0: { x: number; y: number },
        s1: { x: number; y: number },
        s2: { x: number; y: number }
      ) {
        if (Math.abs(cross2D(d0.x, d0.y, d1.x, d1.y, d2.x, d2.y)) < 0.5) return;

        const [a, b, c, d, e, f] = solveAffine(s0, s1, s2, d0, d1, d2);

        ctx.save();
        ctx.beginPath();
        ctx.moveTo(d0.x, d0.y);
        ctx.lineTo(d1.x, d1.y);
        ctx.lineTo(d2.x, d2.y);
        ctx.closePath();
        ctx.clip();
        ctx.transform(a, b, c, d, e, f);
        ctx.drawImage(img, 0, 0, iW, iH);
        ctx.restore();

        // Flat-shaded lighting
        const ax = d1.x - d0.x, ay = d1.y - d0.y, az = d1.z - d0.z;
        const bx = d2.x - d0.x, by = d2.y - d0.y, bz = d2.z - d0.z;
        let Nx = ay * bz - az * by;
        let Ny = az * bx - ax * bz;
        let Nz = ax * by - ay * bx;
        [Nx, Ny, Nz] = normalize3(Nx, Ny, Nz);
        if (Nz < 0) { Nx = -Nx; Ny = -Ny; Nz = -Nz; }

        const diffuse = Math.max(0, dot3(Nx, Ny, Nz, Lx, Ly, Lz));
        const fill = Math.max(0, dot3(Nx, Ny, Nz, Fx, Fy, Fz)) * 0.3;
        const brightness = Math.min(1, 0.22 + diffuse + fill);

        const shadow = Math.max(0, (1 - brightness) * 0.88);
        if (shadow > 0.01) fillTriangle(ctx, d0, d1, d2, `rgba(0,0,0,${shadow.toFixed(3)})`);

        const highlight = Math.max(0, (brightness - 0.52) * 0.75);
        if (highlight > 0.01) fillTriangle(ctx, d0, d1, d2, `rgba(255,255,255,${highlight.toFixed(3)})`);
      }

      // ── RENDER MESH ──────────────────────────────────────────────
      for (let s = 0; s < NUM_AXES; s++) {
        const sNext = (s + 1) % NUM_AXES;

        // Center fan
        drawFacetTri(
          centerDest, destVertex(1, s), destVertex(1, sNext),
          centerSrc, srcVertex(1, s), srcVertex(1, sNext)
        );

        // Quad strips
        for (let r = 1; r < RENDER_RINGS; r++) {
          const d00 = destVertex(r, s),     d10 = destVertex(r, sNext);
          const d01 = destVertex(r + 1, s), d11 = destVertex(r + 1, sNext);
          const s00 = srcVertex(r, s),      s10 = srcVertex(r, sNext);
          const s01 = srcVertex(r + 1, s),  s11 = srcVertex(r + 1, sNext);

          drawFacetTri(d00, d10, d01, s00, s10, s01);
          drawFacetTri(d10, d11, d01, s10, s11, s01);
        }
      }

      // ── MESH EDGE LINES ───────────────────────────────────────────
      ctx.save();
      // Two-pass edge lines: dark shadow seam + color crease (reads as solid geometry)
      ctx.lineWidth = 2.0;
      ctx.strokeStyle = "rgba(0,0,0,0.55)";
      const drawEdges = () => {
        for (let s = 0; s < NUM_AXES; s++) {
          const sNext = (s + 1) % NUM_AXES;
          let prev = { x: cx, y: cy };
          for (let r = 1; r <= RENDER_RINGS; r++) {
            const v = destVertex(r, s);
            ctx.beginPath(); ctx.moveTo(prev.x, prev.y); ctx.lineTo(v.x, v.y); ctx.stroke();
            prev = v;
          }
          for (let r = 1; r <= RENDER_RINGS; r++) {
            const a = destVertex(r, s), b = destVertex(r, sNext);
            ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
          }
        }
      };
      drawEdges(); // pass 1: dark shadow seam
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = `${primaryColor}aa`;
      drawEdges(); // pass 2: color crease on top
      ctx.restore();

      // ── RADAR GRID OVERLAY ────────────────────────────────────────
      ctx.save();
      for (let ring = 1; ring <= 4; ring++) {
        ctx.beginPath();
        for (let s = 0; s < NUM_AXES; s++) {
          const pt = polarToCart(cx, cy, maxR * (ring / 4), angles[s]);
          s === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y);
        }
        ctx.closePath();
        ctx.strokeStyle = ring === 4 ? `${primaryColor}44` : "rgba(255,255,255,0.07)";
        ctx.lineWidth = ring === 4 ? 1.5 : 0.75;
        ctx.setLineDash(ring < 4 ? [3, 4] : []);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Score polygon
      ctx.beginPath();
      for (let s = 0; s < NUM_AXES; s++) {
        const pt = polarToCart(cx, cy, maxR * Math.max(0.05, scoreVals[s]), angles[s]);
        s === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y);
      }
      ctx.closePath();
      ctx.strokeStyle = primaryColor;
      ctx.lineWidth = 2;
      ctx.shadowColor = primaryColor;
      ctx.shadowBlur = 12;
      ctx.stroke();
      ctx.fillStyle = `${primaryColor}15`;
      ctx.fill();
      ctx.shadowBlur = 0;

      // Axis lines
      for (let s = 0; s < NUM_AXES; s++) {
        const outer = polarToCart(cx, cy, maxR, angles[s]);
        ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(outer.x, outer.y);
        ctx.strokeStyle = "rgba(255,255,255,0.1)"; ctx.lineWidth = 0.75; ctx.stroke();
      }

      // Score dots
      for (let s = 0; s < NUM_AXES; s++) {
        const pt = polarToCart(cx, cy, maxR * Math.max(0.05, scoreVals[s]), angles[s]);
        ctx.beginPath(); ctx.arc(pt.x, pt.y, 4.5, 0, 2 * Math.PI);
        ctx.fillStyle = primaryColor;
        ctx.shadowColor = primaryColor; ctx.shadowBlur = 12;
        ctx.fill(); ctx.shadowBlur = 0;
      }
      ctx.restore();

      // ── AXIS LABELS ───────────────────────────────────────────────
      ctx.save();
      const labelR = maxR + 26;
      for (let s = 0; s < NUM_AXES; s++) {
        const pt = polarToCart(cx, cy, labelR, angles[s]);
        ctx.textAlign = pt.x < cx - 8 ? "right" : pt.x > cx + 8 ? "left" : "center";
        ctx.textBaseline = pt.y < cy - 8 ? "bottom" : pt.y > cy + 8 ? "top" : "middle";
        ctx.font = `600 9px 'IBM Plex Mono', monospace`;
        ctx.fillStyle = "rgba(200,200,220,0.65)";
        ctx.fillText(SCORE_LABELS[AXES[s]].toUpperCase(), pt.x, pt.y);
        ctx.font = `700 11px 'IBM Plex Mono', monospace`;
        ctx.fillStyle = primaryColor;
        ctx.fillText(`${scores[AXES[s]]}`, pt.x, pt.y + (pt.y < cy ? -13 : 13));
      }
      ctx.restore();
    };

    img.src = imageBase64;
  }, [scores, faceLandmarks, imageBase64, primaryColor, size]);

  return (
    <canvas
      ref={canvasRef}
      style={{ display: "block", maxWidth: "100%", height: "auto" }}
    />
  );
}
