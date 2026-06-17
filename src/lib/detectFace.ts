import {
  FaceDetector,
  FaceLandmarker,
  FilesetResolver,
} from "@mediapipe/tasks-vision";
import { FaceLandmarks } from "./archetypes";

// MediaPipe CDN for WASM assets
const WASM_PATH =
  "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm";

// Singleton instances — loaded once, reused
let faceDetector: FaceDetector | null = null;
let faceLandmarker: FaceLandmarker | null = null;
let loading = false;
let loadPromise: Promise<void> | null = null;

async function loadModels() {
  if (faceDetector && faceLandmarker) return;
  if (loadPromise) return loadPromise;
  loading = true;
  loadPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(WASM_PATH);

    [faceDetector, faceLandmarker] = await Promise.all([
      FaceDetector.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite",
          delegate: "GPU",
        },
        runningMode: "IMAGE",
        minDetectionConfidence: 0.5,
      }),
      FaceLandmarker.createFromOptions(vision, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task",
          delegate: "GPU",
        },
        runningMode: "IMAGE",
        numFaces: 1,
        minFaceDetectionConfidence: 0.5,
        minFacePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
        outputFaceBlendshapes: false,
        outputFacialTransformationMatrixes: false,
      }),
    ]);
    loading = false;
  })();
  return loadPromise;
}

// MediaPipe FaceMesh canonical landmark indices for each radar axis.
// These are stable across the 478-point model.
// Each entry is an array of indices to average for the control point.
const AXIS_LANDMARK_INDICES = [
  [234, 227, 116],    // charisma       → right cheek center
  [10, 151, 9],       // mainCharacter  → forehead top
  [1, 4, 5],          // toxicity       → nose tip / bridge
  [127, 162, 21],     // sigma          → right temple
  [454, 323, 361],    // socialBattery  → left cheek center
  [152, 175, 199],    // npcVibes       → chin bottom
  [33, 130, 7],       // rizzLevel      → right eye outer
  [362, 359, 263],    // delusion       → left eye outer
  [61, 40, 37],       // unhinged       → right mouth corner
  [291, 270, 267],    // comebackEra    → left mouth corner
];

function avgLandmarks(
  landmarks: Array<{ x: number; y: number; z: number }>,
  indices: number[]
): { x: number; y: number } {
  let sx = 0, sy = 0;
  let count = 0;
  for (const idx of indices) {
    if (landmarks[idx]) {
      sx += landmarks[idx].x;
      sy += landmarks[idx].y;
      count++;
    }
  }
  return count > 0 ? { x: sx / count, y: sy / count } : { x: 0.5, y: 0.5 };
}

export interface DetectFaceResult {
  faceLandmarks: FaceLandmarks;
  croppedImageBase64: string;
}

/**
 * Loads MediaPipe models, detects the face, extracts 10 control-point landmarks,
 * and returns a cropped image (face + hair, no neck/body).
 */
export async function detectFaceAndLandmarks(
  imageBase64: string
): Promise<DetectFaceResult> {
  await loadModels();

  // Draw image onto offscreen canvas for MediaPipe
  const img = await loadImage(imageBase64);
  const W = img.naturalWidth;
  const H = img.naturalHeight;

  const offscreen = document.createElement("canvas");
  offscreen.width = W;
  offscreen.height = H;
  const octx = offscreen.getContext("2d")!;
  octx.drawImage(img, 0, 0);

  // ── Face detection → bounding box ──────────────────────────────
  let cropBox = { x: 0, y: 0, w: W, h: H }; // fallback: full image

  if (faceDetector) {
    const detResult = faceDetector.detect(offscreen);
    const det = detResult.detections?.[0];
    if (det?.boundingBox) {
      const bb = det.boundingBox;
      const padX = bb.width * 0.18;
      // Enough head room for hair (will be collapsed by warp boundary pins)
      const padTop = bb.height * 0.38;
      // Cut BELOW the chin — negative pad removes neck/shoulders entirely
      const padBot = -bb.height * 0.06;

      const x = Math.max(0, bb.originX - padX);
      const y = Math.max(0, bb.originY - padTop);
      const x2 = Math.min(W, bb.originX + bb.width + padX);
      const y2 = Math.min(H, bb.originY + bb.height + padBot);
      cropBox = { x, y, w: x2 - x, h: y2 - y };
    }
  }

  // ── Crop to face ────────────────────────────────────────────────
  const cropCanvas = document.createElement("canvas");
  const cSize = Math.max(cropBox.w, cropBox.h); // square output
  cropCanvas.width = cSize;
  cropCanvas.height = cSize;
  const cctx = cropCanvas.getContext("2d")!;
  const offsetX = (cSize - cropBox.w) / 2;
  const offsetY = (cSize - cropBox.h) / 2;
  cctx.drawImage(
    img,
    cropBox.x, cropBox.y, cropBox.w, cropBox.h,
    offsetX, offsetY, cropBox.w, cropBox.h
  );
  const croppedImageBase64 = cropCanvas.toDataURL("image/png");

  // ── FaceLandmarker on the ORIGINAL image ────────────────────────
  // We run landmarks on the original so coordinates are in original image space,
  // then transform them to cropped-image space for the warp.
  let controlPoints: Array<{ x: number; y: number }> = AXIS_LANDMARK_INDICES.map(
    () => ({ x: 0.5, y: 0.5 })
  );

  if (faceLandmarker) {
    const lmResult = faceLandmarker.detect(offscreen);
    const lms = lmResult.faceLandmarks?.[0];

    if (lms && lms.length >= 468) {
      // Raw control points in original [0..1] space
      const rawPoints = AXIS_LANDMARK_INDICES.map((indices) =>
        avgLandmarks(lms, indices)
      );

      // Transform from original image space → cropped square space
      controlPoints = rawPoints.map((pt) => {
        const px = pt.x * W; // pixel coords in original
        const py = pt.y * H;
        // Map into the crop box, then into the square canvas
        const nx = (px - cropBox.x + offsetX) / cSize;
        const ny = (py - cropBox.y + offsetY) / cSize;
        return {
          x: Math.max(0, Math.min(1, nx)),
          y: Math.max(0, Math.min(1, ny)),
        };
      });
    }
  }

  const faceLandmarks: FaceLandmarks = {
    controlPoints,
    boundingBox: {
      x: cropBox.x / W,
      y: cropBox.y / H,
      w: cropBox.w / W,
      h: cropBox.h / H,
    },
  };

  return { faceLandmarks, croppedImageBase64 };
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}
