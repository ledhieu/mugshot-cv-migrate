// Inverse Distance Weighting (IDW) mesh warp engine.
// For each output pixel, computes where to sample in the source image
// based on control point displacements — same math as Photoshop puppet warp.

export interface Point { x: number; y: number }

export interface WarpConfig {
  srcPoints: Point[];  // original control point positions (normalized 0–1)
  dstPoints: Point[];  // modified (dragged) positions (normalized 0–1)
}

export interface WarpExample {
  id: string;
  createdAt: string;
  faceThumb: string;          // base64 thumbnail (256px)
  srcPoints: Point[];
  dstPoints: Point[];
  offsets: Point[];           // dstPoints - srcPoints (convenience)
  archetypeKey?: string;
  scores?: Record<string, number>;
  notes?: string;
  qualityRating?: number;     // 1–5 set by user
}

export interface WarpRating {
  id: string;
  createdAt: string;
  faceThumb: string;
  generatedOffsets: Point[];  // what the AI suggested
  rating: number;             // 1–5
  notes?: string;
}

// ── Core warp computation ─────────────────────────────────────────────────────

const IDW_POWER = 2;    // higher = sharper influence falloff
const IDW_EPSILON = 1e-5; // prevents division by zero at exact control points
const GRID_DIVISIONS = 28; // mesh resolution (28×28 quads = 3136 triangles)

/**
 * Compute the source pixel for each vertex of a GRID_DIVISIONS × GRID_DIVISIONS grid.
 * Returns a 2D array [gy][gx] = { srcX, srcY } in pixel coords.
 */
function buildWarpGrid(
  srcPts: Point[],
  dstPts: Point[],
  canvasW: number,
  canvasH: number
): Array<Array<{ srcX: number; srcY: number }>> {
  const G = GRID_DIVISIONS;
  const grid: Array<Array<{ srcX: number; srcY: number }>> = [];

  // delta[i] = src - dst  (how far back to look in the source)
  const deltas = srcPts.map((s, i) => ({ dx: s.x - dstPts[i].x, dy: s.y - dstPts[i].y }));

  for (let gy = 0; gy <= G; gy++) {
    grid[gy] = [];
    for (let gx = 0; gx <= G; gx++) {
      const nx = gx / G;   // normalized output coordinate
      const ny = gy / G;

      // IDW: for this output pixel, weighted average of deltas from each control point
      let totalW = 0;
      let wdx = 0;
      let wdy = 0;

      for (let i = 0; i < dstPts.length; i++) {
        const d2 = (nx - dstPts[i].x) ** 2 + (ny - dstPts[i].y) ** 2;
        const w = 1 / (d2 ** (IDW_POWER / 2) + IDW_EPSILON);
        totalW += w;
        wdx += w * deltas[i].dx;
        wdy += w * deltas[i].dy;
      }

      const dispX = wdx / totalW;
      const dispY = wdy / totalW;

      // Source pixel = output pixel + displacement (clamped to image bounds)
      grid[gy][gx] = {
        srcX: Math.max(0, Math.min(canvasW - 1, (nx + dispX) * canvasW)),
        srcY: Math.max(0, Math.min(canvasH - 1, (ny + dispY) * canvasH)),
      };
    }
  }

  return grid;
}

/**
 * Solve the affine transform mapping source triangle → dest triangle.
 * Returns [a, b, c, d, e, f] for ctx.transform(a,b,c,d,e,f).
 */
function solveAffine(
  sx0: number, sy0: number,
  sx1: number, sy1: number,
  sx2: number, sy2: number,
  dx0: number, dy0: number,
  dx1: number, dy1: number,
  dx2: number, dy2: number
): [number, number, number, number, number, number] {
  const dx1r = sx1 - sx0, dx2r = sx2 - sx0;
  const dy1r = sy1 - sy0, dy2r = sy2 - sy0;
  const det = dx1r * dy2r - dx2r * dy1r;
  if (Math.abs(det) < 1e-10) return [1, 0, 0, 1, 0, 0];
  const dqx1 = dx1 - dx0, dqx2 = dx2 - dx0;
  const dqy1 = dy1 - dy0, dqy2 = dy2 - dy0;
  const a = (dqx1 * dy2r - dqx2 * dy1r) / det;
  const c = (dqx2 * dx1r - dqx1 * dx2r) / det;
  const b = (dqy1 * dy2r - dqy2 * dy1r) / det;
  const d = (dqy2 * dx1r - dqy1 * dx2r) / det;
  return [a, b, c, d, dx0 - a * sx0 - c * sy0, dy0 - b * sx0 - d * sy0];
}

/**
 * Draw a textured triangle using an affine mapping from source → dest.
 * dest coords are in output (canvas) space; src coords are in source image space.
 */
function drawTexturedTri(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  dx0: number, dy0: number,
  dx1: number, dy1: number,
  dx2: number, dy2: number,
  sx0: number, sy0: number,
  sx1: number, sy1: number,
  sx2: number, sy2: number
) {
  // Skip degenerate triangles
  if (Math.abs((dx1 - dx0) * (dy2 - dy0) - (dx2 - dx0) * (dy1 - dy0)) < 0.5) return;

  const [a, b, c, d, e, f] = solveAffine(
    sx0, sy0, sx1, sy1, sx2, sy2,
    dx0, dy0, dx1, dy1, dx2, dy2
  );

  ctx.save();
  ctx.beginPath();
  ctx.moveTo(dx0, dy0);
  ctx.lineTo(dx1, dy1);
  ctx.lineTo(dx2, dy2);
  ctx.closePath();
  ctx.clip();
  ctx.transform(a, b, c, d, e, f);
  ctx.drawImage(img, 0, 0);
  ctx.restore();
}

/**
 * Main render: apply warp to `img` and draw result onto `ctx`.
 *
 * Source pixel coordinates are computed in 0..canvasW space, so we first
 * blit the image into an offscreen canvas at exactly canvasW×canvasH.
 * This ensures source coords always map within the image regardless of
 * the image's natural resolution (e.g. a 256px thumbnail on a 400px canvas).
 */
export function renderWarp(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  srcPts: Point[],
  dstPts: Point[],
  canvasW: number,
  canvasH: number
) {
  ctx.clearRect(0, 0, canvasW, canvasH);

  // Pre-scale image to canvas dimensions so source coords are always valid
  const scaled = document.createElement("canvas");
  scaled.width = canvasW;
  scaled.height = canvasH;
  scaled.getContext("2d")!.drawImage(img, 0, 0, canvasW, canvasH);

  if (srcPts.length !== dstPts.length || srcPts.length === 0) {
    ctx.drawImage(scaled, 0, 0);
    return;
  }

  const grid = buildWarpGrid(srcPts, dstPts, canvasW, canvasH);
  const G = GRID_DIVISIONS;
  const qw = canvasW / G;
  const qh = canvasH / G;

  for (let gy = 0; gy < G; gy++) {
    for (let gx = 0; gx < G; gx++) {
      const ox0 = gx * qw,       oy0 = gy * qh;
      const ox1 = (gx + 1) * qw, oy1 = gy * qh;
      const ox2 = gx * qw,       oy2 = (gy + 1) * qh;
      const ox3 = (gx + 1) * qw, oy3 = (gy + 1) * qh;

      const { srcX: sx0, srcY: sy0 } = grid[gy][gx];
      const { srcX: sx1, srcY: sy1 } = grid[gy][gx + 1];
      const { srcX: sx2, srcY: sy2 } = grid[gy + 1][gx];
      const { srcX: sx3, srcY: sy3 } = grid[gy + 1][gx + 1];

      drawTexturedTri(ctx, scaled, ox0, oy0, ox1, oy1, ox2, oy2, sx0, sy0, sx1, sy1, sx2, sy2);
      drawTexturedTri(ctx, scaled, ox1, oy1, ox3, oy3, ox2, oy2, sx1, sy1, sx3, sy3, sx2, sy2);
    }
  }
}

// ── Puppet Warp (Photoshop-style, forward mapping) ───────────────────────────

export type FalloffType = "smooth" | "sharp" | "linear" | "root";

const PUPPET_GRID = 48; // denser mesh for smoother deformation

/**
 * Falloff functions — all take r in [0, 1] and return weight in [0, 1].
 * At r=0 (pin center): weight = 1. At r=1 (radius edge): weight = 0.
 */
const FALLOFF: Record<FalloffType, (r: number) => number> = {
  // Cubic Hermite — Blender "Smooth" default. Zero derivative at both ends.
  smooth: (r) => 1 - 3 * r * r + 2 * r * r * r,
  // Quartic — faster falloff, tight influence around pin.
  sharp:  (r) => Math.pow(1 - r, 4),
  // Linear — constant rate, Blender "Linear".
  linear: (r) => 1 - r,
  // Square root — slow falloff, very wide spread. Blender "Root".
  root:   (r) => Math.sqrt(1 - r),
};

/**
 * Compute the output (displaced) position for a source mesh vertex.
 *
 * @param vx, vy  Vertex position in normalized [0..1] source space
 * @param srcPts  Pin anchor positions in source space (where pins are stuck)
 * @param dstPts  Pin target positions in output space (where pins were dragged)
 * @param radius  Influence radius in normalized units (0..1)
 * @param falloff Falloff curve type
 */
function puppetDisplace(
  vx: number,
  vy: number,
  srcPts: Point[],
  dstPts: Point[],
  radius: number,
  falloff: FalloffType,
  boundarySrc?: Point[],
  boundaryDst?: Point[],
  boundaryRadius?: number,
): { ox: number; oy: number } {
  const fn = FALLOFF[falloff];
  let totalW = 0;
  let wdx = 0;
  let wdy = 0;

  // Internal control pins
  for (let i = 0; i < srcPts.length; i++) {
    const dist = Math.hypot(vx - srcPts[i].x, vy - srcPts[i].y);
    const r = dist / radius;
    if (r >= 1) continue;
    const w = fn(r);
    totalW += w;
    wdx += w * (dstPts[i].x - srcPts[i].x);
    wdy += w * (dstPts[i].y - srcPts[i].y);
  }

  // Boundary anchor pins (wider radius, root falloff for gradual pull to edge)
  if (boundarySrc && boundaryDst) {
    const bRadius = boundaryRadius ?? 0.65;
    const bFn = FALLOFF.root; // slow falloff = wide, smooth edge influence
    for (let i = 0; i < boundarySrc.length; i++) {
      const dist = Math.hypot(vx - boundarySrc[i].x, vy - boundarySrc[i].y);
      const r = dist / bRadius;
      if (r >= 1) continue;
      const w = bFn(r);
      totalW += w;
      wdx += w * (boundaryDst[i].x - boundarySrc[i].x);
      wdy += w * (boundaryDst[i].y - boundarySrc[i].y);
    }
  }

  if (totalW < 1e-10) {
    return { ox: vx, oy: vy };
  }

  return {
    ox: vx + wdx / totalW,
    oy: vy + wdy / totalW,
  };
}

export interface BoundaryPins {
  /** Source positions in normalized image space — where in the face image each edge pin anchors */
  src: Point[];
  /** Dest positions in normalized canvas space — where the pin should appear in the output */
  dst: Point[];
  /** Influence radius for boundary pins (larger = wider pull to edge). Default 0.65 */
  radius?: number;
}

/**
 * Puppet Warp (Photoshop-style forward mapping).
 *
 * The mesh is built in SOURCE image space. Each vertex is pushed to a new
 * OUTPUT position by the weighted influence of nearby pins. Source triangles
 * are then rendered into their displaced output positions.
 *
 * boundaryPins adds fixed "edge anchor" pins that pull the face image texture
 * to the polygon boundary, producing the straight-edge fill and hair-collapse
 * effect seen in the POLA APEX reference images.
 *
 * @param srcPts       Internal control point anchors (normalized source [0..1])
 * @param dstPts       Internal control point targets (normalized output [0..1])
 * @param radius       Influence radius for internal pins
 * @param falloff      Falloff curve
 * @param showMesh     Draw wireframe (debug)
 * @param boundaryPins Optional edge anchor pins for polygon-fill effect
 */
export function renderPuppetWarp(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | HTMLCanvasElement,
  srcPts: Point[],
  dstPts: Point[],
  canvasW: number,
  canvasH: number,
  radius: number = 0.35,
  falloff: FalloffType = "smooth",
  showMesh: boolean = false,
  boundaryPins?: BoundaryPins
) {
  ctx.clearRect(0, 0, canvasW, canvasH);

  // Pre-scale image to canvas size so all source coords are in [0..canvasW]
  const scaled = document.createElement("canvas");
  scaled.width = canvasW;
  scaled.height = canvasH;
  scaled.getContext("2d")!.drawImage(img, 0, 0, canvasW, canvasH);

  const G = PUPPET_GRID;

  // Build mesh: for each grid vertex compute source pos + output pos
  // srcV[gy][gx] = (gx/G, gy/G) in normalized coords → pixel
  // outV[gy][gx] = displaced position in normalized coords → pixel
  const outV: Array<Array<{ x: number; y: number }>> = [];

  for (let gy = 0; gy <= G; gy++) {
    outV[gy] = [];
    for (let gx = 0; gx <= G; gx++) {
      const vx = gx / G;
      const vy = gy / G;
      const { ox, oy } = puppetDisplace(
        vx, vy, srcPts, dstPts, radius, falloff,
        boundaryPins?.src, boundaryPins?.dst, boundaryPins?.radius
      );
      outV[gy][gx] = { x: ox * canvasW, y: oy * canvasH };
    }
  }

  const qw = canvasW / G;
  const qh = canvasH / G;

  // Forward render: source quad → displaced output quad
  for (let gy = 0; gy < G; gy++) {
    for (let gx = 0; gx < G; gx++) {
      // Source (image space) quad corners — fixed grid
      const sx00 = gx * qw,       sy00 = gy * qh;
      const sx10 = (gx + 1) * qw, sy10 = gy * qh;
      const sx01 = gx * qw,       sy01 = (gy + 1) * qh;
      const sx11 = (gx + 1) * qw, sy11 = (gy + 1) * qh;

      // Output (canvas space) quad corners — displaced
      const { x: ox00, y: oy00 } = outV[gy][gx];
      const { x: ox10, y: oy10 } = outV[gy][gx + 1];
      const { x: ox01, y: oy01 } = outV[gy + 1][gx];
      const { x: ox11, y: oy11 } = outV[gy + 1][gx + 1];

      // Upper triangle: (00, 10, 01)
      drawTexturedTri(
        ctx, scaled,
        ox00, oy00, ox10, oy10, ox01, oy01,  // output (dest)
        sx00, sy00, sx10, sy10, sx01, sy01   // source
      );
      // Lower triangle: (10, 11, 01)
      drawTexturedTri(
        ctx, scaled,
        ox10, oy10, ox11, oy11, ox01, oy01,
        sx10, sy10, sx11, sy11, sx01, sy01
      );

      // Optional mesh wireframe
      if (showMesh) {
        ctx.beginPath();
        ctx.moveTo(ox00, oy00); ctx.lineTo(ox10, oy10);
        ctx.moveTo(ox00, oy00); ctx.lineTo(ox01, oy01);
        ctx.strokeStyle = "rgba(168,85,247,0.18)";
        ctx.lineWidth = 0.4;
        ctx.stroke();
      }
    }
  }
}

/**
 * Resize an image to a square thumbnail (base64 PNG).
 */
export async function makeThumb(imageBase64: string, size = 256): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement("canvas");
      c.width = size; c.height = size;
      c.getContext("2d")!.drawImage(img, 0, 0, size, size);
      resolve(c.toDataURL("image/jpeg", 0.8));
    };
    img.src = imageBase64;
  });
}

/**
 * Compute offsets (dst - src) for storage.
 */
export function computeOffsets(srcPts: Point[], dstPts: Point[]): Point[] {
  return srcPts.map((s, i) => ({ x: dstPts[i].x - s.x, y: dstPts[i].y - s.y }));
}

/**
 * Apply stored offsets to a set of source points → dstPoints.
 */
export function applyOffsets(srcPts: Point[], offsets: Point[]): Point[] {
  return srcPts.map((s, i) => ({ x: s.x + offsets[i].x, y: s.y + offsets[i].y }));
}
