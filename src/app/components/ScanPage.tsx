import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { ArrowLeft } from "lucide-react";
import { CameraCapture } from "./CameraCapture";
import { analyzeFace } from "../../lib/analyzeface";
import { FaceAnalysis, FaceLandmarks } from "../../lib/archetypes";
import { ProcessingPage } from "./ProcessingPage";
import { ModelReadinessBar } from "./ModelReadinessBar";
import { BgRemovalReview } from "./BgRemovalReview";
import { FaceLandmarkReview } from "./FaceLandmarkReview";
import { getBgRemovalStatus, onBgRemovalProgress } from "../../lib/removeBackground";

const DEV_BG_REVIEW = true;
const DEV_LANDMARK_REVIEW = true;

export function storeResult(analysis: FaceAnalysis, imageBase64: string, shareId?: string) {
  sessionStorage.setItem("facecv_analysis", JSON.stringify(analysis));
  sessionStorage.setItem("facecv_image", imageBase64);
  if (shareId) sessionStorage.setItem("facecv_shareId", shareId);
}

type Stage = "idle" | "processing" | "bg_review" | "landmark_review";

interface BgReviewData { original: string; removed: string; elapsedMs: number }
interface LandmarkReviewData { image: string; landmarks: FaceLandmarks; elapsedMs: number }

export function ScanPage() {
  const navigate = useNavigate();
  const [stage, setStage] = useState<Stage>("idle");
  const [statusMsg, setStatusMsg] = useState("");
  const [bgReviewData, setBgReviewData] = useState<BgReviewData | null>(null);
  const [landmarkReviewData, setLandmarkReviewData] = useState<LandmarkReviewData | null>(null);
  const [modelReady, setModelReady] = useState(() => getBgRemovalStatus() === "ready");
  const [modelProgress, setModelProgress] = useState(0);

  useEffect(() => {
    // Only subscribe to progress — do NOT eagerly trigger model load here.
    // Model init fires inside removeBackground() when the user confirms their photo.
    // This keeps the scan page fully interactive until the user actually needs the model.
    const unsub = onBgRemovalProgress((pct) => {
      setModelProgress(pct);
      if (pct >= 100) setModelReady(true);
    });
    return unsub;
  }, []);

  const runLandmarks = async (cleanImage: string) => {
    let faceLandmarks: FaceLandmarks | undefined;
    let croppedImage = cleanImage;
    try {
      setStatusMsg("Detecting face landmarks...");
      const t0 = performance.now();
      const { detectFaceAndLandmarks } = await import("../../lib/detectFace");
      const result = await detectFaceAndLandmarks(cleanImage);
      const elapsed = performance.now() - t0;
      faceLandmarks = result.faceLandmarks;
      croppedImage = result.croppedImageBase64;
      if (DEV_LANDMARK_REVIEW) {
        setLandmarkReviewData({ image: croppedImage, landmarks: faceLandmarks, elapsedMs: elapsed });
        setStage("landmark_review");
        return;
      }
    } catch (err) {
      console.warn("Face detection failed, continuing:", err);
    }
    await runAnalysis(croppedImage, faceLandmarks);
  };

  const runAnalysis = async (workingImage: string, faceLandmarks?: FaceLandmarks) => {
    setStage("processing");
    try {
      setStatusMsg("Reading your face...");
      await new Promise((r) => setTimeout(r, 200));
      setStatusMsg("Consulting the ancient texts...");
      const analysis = await analyzeFace(workingImage);
      if (faceLandmarks) analysis.faceLandmarks = faceLandmarks;
      setStatusMsg("Assigning your archetype...");
      await new Promise((r) => setTimeout(r, 400));
      let shareId: string | undefined;
      try {
        const { saveResult } = await import("../../lib/supabase");
        shareId = await saveResult(analysis, workingImage);
      } catch {
        shareId = crypto.randomUUID();
      }
      storeResult(analysis, workingImage, shareId);
      navigate(`/results/${shareId}`);
    } catch (err) {
      console.error(err);
      setStatusMsg("Something went wrong. Try again.");
      setTimeout(() => setStage("idle"), 2000);
    }
  };

  const handleCapture = async (imageBase64: string) => {
    setStage("processing");
    let workingImage = imageBase64;
    try {
      setStatusMsg(modelReady ? "Removing background..." : "Finishing model load...");
      const { removeBackground } = await import("../../lib/removeBackground");
      const t0 = performance.now();
      workingImage = await removeBackground(imageBase64);
      const elapsed = performance.now() - t0;
      if (DEV_BG_REVIEW) {
        setBgReviewData({ original: imageBase64, removed: workingImage, elapsedMs: elapsed });
        setStage("bg_review");
        return;
      }
    } catch (err) {
      console.warn("BG removal failed, continuing:", err);
    }
    await runLandmarks(workingImage);
  };

  if (stage === "bg_review" && bgReviewData) {
    return (
      <BgRemovalReview
        original={bgReviewData.original}
        removed={bgReviewData.removed}
        elapsedMs={bgReviewData.elapsedMs}
        onContinue={async (cleanImage) => {
          setStage("processing");
          await runLandmarks(cleanImage);
        }}
        onRetake={() => { setBgReviewData(null); setStage("idle"); }}
      />
    );
  }

  if (stage === "landmark_review" && landmarkReviewData) {
    return (
      <FaceLandmarkReview
        image={landmarkReviewData.image}
        landmarks={landmarkReviewData.landmarks}
        elapsedMs={landmarkReviewData.elapsedMs}
        onContinue={async () => {
          await runAnalysis(landmarkReviewData.image, landmarkReviewData.landmarks);
        }}
        onRetake={() => { setLandmarkReviewData(null); setStage("idle"); }}
      />
    );
  }

  if (stage === "processing") {
    return <ProcessingPage message={statusMsg} />;
  }

  return (
    <div style={{ minHeight: "100vh", background: "#fef3e5", fontFamily: "'Inter', system-ui, sans-serif", color: "#371010", display: "flex", flexDirection: "column" }}>

      {/* Header */}
      <div style={{ padding: "16px 24px", borderBottom: "1px solid rgba(55,16,16,0.08)", display: "flex", alignItems: "center", gap: 12, background: "#fef3e5" }}>
        <button
          onClick={() => navigate("/")}
          style={{ color: "#7a5c4a", background: "none", border: "none", cursor: "pointer", display: "flex", alignItems: "center", gap: 6 }}
        >
          <ArrowLeft size={16} />
          <span style={{ fontSize: 13 }}>Back</span>
        </button>
        <span style={{ color: "#d4b896", fontSize: 13 }}>·</span>
        <span style={{ fontFamily: "'Piazzolla', serif", color: "#240703", fontSize: 13, fontWeight: 500 }}>Face Scan</span>

        {/* Model loading chip */}
        {!modelReady && (
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8, padding: "4px 12px", borderRadius: 20, background: "#fce2c1", border: "1px solid #f9d6a7" }}>
            <div style={{ width: 48, height: 3, borderRadius: 2, background: "rgba(36,7,3,0.1)", overflow: "hidden" }}>
              <div style={{ height: "100%", width: `${modelProgress}%`, background: "#240703", borderRadius: 2, transition: "width 0.3s ease" }} />
            </div>
            <span style={{ color: "#7a5c4a", fontSize: 11 }}>AI loading {modelProgress}%</span>
          </div>
        )}

        {(DEV_BG_REVIEW || DEV_LANDMARK_REVIEW) && (
          <div style={{ marginLeft: modelReady ? "auto" : 8, display: "flex", gap: 6 }}>
            {DEV_BG_REVIEW && <span style={{ padding: "3px 8px", borderRadius: 20, background: "rgba(251,191,36,0.15)", border: "1px solid rgba(251,191,36,0.4)", color: "#92660a", fontSize: 10 }}>BG</span>}
            {DEV_LANDMARK_REVIEW && <span style={{ padding: "3px 8px", borderRadius: 20, background: "rgba(55,16,16,0.08)", border: "1px solid rgba(55,16,16,0.15)", color: "#7a5c4a", fontSize: 10 }}>LM</span>}
          </div>
        )}
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "40px 24px" }}>
        <div style={{ marginBottom: 32, textAlign: "center" }}>
          <h2 style={{ fontFamily: "'Piazzolla', serif", fontSize: 28, fontWeight: 600, color: "#240703", marginBottom: 8 }}>
            Let's read your face
          </h2>
          <p style={{ color: "#7a5c4a", fontSize: 14 }}>Center your face in frame. Good lighting helps.</p>
          {!modelReady && (
            <p style={{ color: "#a08060", fontSize: 12, marginTop: 8 }}>
              Background removal AI loading ({modelProgress}%) — you can still scan.
            </p>
          )}
        </div>
        <CameraCapture onCapture={handleCapture} />
      </div>

      <ModelReadinessBar />
    </div>
  );
}
