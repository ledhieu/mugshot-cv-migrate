// Background removal singleton — model loads once, cached in browser Cache Storage.
// Subsequent calls are instant. Progress is broadcast to subscribers.

type ProgressListener = (pct: number, stage: string) => void;

interface BgRemovalState {
  status: "idle" | "loading" | "ready" | "error";
  progress: number; // 0–100
  stage: string;
}

const state: BgRemovalState = { status: "idle", progress: 0, stage: "" };
const listeners = new Set<ProgressListener>();
let initPromise: Promise<void> | null = null;

function notify(pct: number, stage: string) {
  state.progress = pct;
  state.stage = stage;
  listeners.forEach((l) => l(pct, stage));
}

/** Subscribe to loading progress. Returns unsubscribe fn. */
export function onBgRemovalProgress(cb: ProgressListener): () => void {
  listeners.add(cb);
  // Fire immediately with current state so late subscribers are in sync
  cb(state.progress, state.stage);
  return () => listeners.delete(cb);
}

export function getBgRemovalStatus() {
  return state.status;
}

// @imgly/background-removal reads navigator.hardwareConcurrency to set ORT numThreads,
// then ORT warns when numThreads > 1 without crossOriginIsolated headers.
// Shadow it to 1 so ORT initialises in single-threaded mode silently.
// Scoped to this module's execution — restored after init completes.
function patchHardwareConcurrency(): () => void {
  const descriptor = Object.getOwnPropertyDescriptor(Navigator.prototype, "hardwareConcurrency");
  Object.defineProperty(navigator, "hardwareConcurrency", {
    get: () => 1,
    configurable: true,
  });
  return () => {
    if (descriptor) {
      Object.defineProperty(navigator, "hardwareConcurrency", descriptor);
    } else {
      // @ts-expect-error restoring original
      delete navigator.hardwareConcurrency;
    }
  };
}

/** Call this as early as possible (App mount) to start model download in background. */
export function initBgRemoval(): Promise<void> {
  if (initPromise) return initPromise;
  state.status = "loading";

  initPromise = (async () => {
    const restoreConcurrency = patchHardwareConcurrency();
    try {
      const { removeBackground } = await import("@imgly/background-removal");

      const blob = await new Promise<Blob>((resolve) => {
        const c = document.createElement("canvas");
        c.width = 8; c.height = 8;
        c.getContext("2d")!.fillRect(0, 0, 8, 8);
        c.toBlob((b) => resolve(b!), "image/png");
      });

      await removeBackground(blob, {
        model: "medium",
        // Offload ONNX to a Web Worker — keeps the main thread unblocked
        proxyToWorker: true,
        progress: (key: string, current: number, total: number) => {
          if (total > 0) {
            const pct = Math.round((current / total) * 100);
            const stage = key.includes("wasm")
              ? "Loading AI runtime"
              : key.includes("model") || key.includes("onnx")
              ? "Loading segmentation model"
              : "Initializing";
            notify(pct, stage);
          }
        },
      });

      state.status = "ready";
      notify(100, "Ready");
    } catch (err) {
      console.warn("BG removal init failed:", err);
      state.status = "error";
      notify(100, "Error");
    } finally {
      restoreConcurrency();
    }
  })();

  return initPromise;
}

// Point this at your local rembg server during dev.
// Set to null to skip and go straight to @imgly browser fallback.
const DEV_API_URL = "http://localhost:8080/api/remove-bg";

async function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

/**
 * Apply a soft elliptical vignette mask to a transparent PNG.
 * This cuts out anything outside the face oval (neck, shoulders, clothing)
 * without hard edges — the fade is gradual so it blends naturally.
 *
 * cx, cy = ellipse center (0..1 relative to image). Default: horizontally
 * centered, slightly above mid (0.5, 0.42) to favour the face over the chin.
 * rx, ry = ellipse radii (0..1). Feather controls the gradient softness.
 */
async function applyFaceEllipseMask(
  transparentPng: string,
  cx = 0.5,
  cy = 0.42,
  rx = 0.44,
  ry = 0.50,
  feather = 0.08
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const W = img.width, H = img.height;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d")!;

      // Draw the BG-removed image first
      ctx.drawImage(img, 0, 0);

      // Create the elliptical mask using globalCompositeOperation.
      // We draw a radial gradient that is opaque inside the ellipse and
      // transparent outside, then use 'destination-in' to cut the image.
      const grd = ctx.createRadialGradient(
        cx * W, cy * H, 0,             // inner circle (centre)
        cx * W, cy * H, Math.max(rx * W, ry * H) // outer circle
      );
      // Solid inside the face, transparent beyond with feathered edge
      const innerStop = 1 - feather;
      grd.addColorStop(0, "rgba(0,0,0,1)");
      grd.addColorStop(innerStop, "rgba(0,0,0,1)");
      grd.addColorStop(1, "rgba(0,0,0,0)");

      // Scale canvas to produce the ellipse (radial gradient is always circular)
      ctx.save();
      ctx.scale(1, (ry * H) / (rx * W)); // stretch vertically to make oval
      ctx.globalCompositeOperation = "destination-in";
      ctx.fillStyle = grd;
      ctx.fillRect(0, 0, W, H / ((ry * H) / (rx * W)));
      ctx.restore();

      resolve(c.toDataURL("image/png"));
    };
    img.src = transparentPng;
  });
}

/** Remove background from a base64 image. Waits for model if still loading. */
export async function removeBackground(imageBase64: string): Promise<string> {
  // Strip data URL prefix for transmission
  const base64Data = imageBase64.includes(",")
    ? imageBase64.split(",")[1]
    : imageBase64;

  // 1 — Try local dev API first
  if (DEV_API_URL) {
    try {
      const res = await fetch(DEV_API_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64Data }),
      });

      if (res.ok) {
        const blob = await res.blob();
        const base64 = await blobToBase64(blob);
        return applyFaceEllipseMask(base64);
      }
      console.warn("Local BG removal API returned", res.status, "— falling back to @imgly");
    } catch (err) {
      console.warn("Local BG removal API unreachable — falling back to @imgly:", err);
    }
  }

  // 2 — Fall back to browser-side @imgly (waits for model if still loading)
  await initBgRemoval();

  const { removeBackground: removeBg } = await import("@imgly/background-removal");

  const fetchRes = await fetch(imageBase64);
  const blob = await fetchRes.blob();

  const resultBlob = await removeBg(blob, {
    model: "medium",
    output: { postProcessMask: true },
    proxyToWorker: true,
  });

  const base64 = await blobToBase64(resultBlob);
  return applyFaceEllipseMask(base64);
}
