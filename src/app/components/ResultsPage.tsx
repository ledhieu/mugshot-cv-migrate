import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router";
import { FaceAnalysis } from "../../lib/archetypes";
import { CVCard } from "./CVCard";
import { ProcessingPage } from "./ProcessingPage";

export function ResultsPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [analysis, setAnalysis] = useState<FaceAnalysis | null>(null);
  const [imageBase64, setImageBase64] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    const load = async () => {
      setLoading(true);

      // Try session storage first (fresh analysis)
      const storedAnalysis = sessionStorage.getItem("facecv_analysis");
      const storedImage = sessionStorage.getItem("facecv_image");
      const storedShareId = sessionStorage.getItem("facecv_shareId");

      if (storedAnalysis && storedImage && storedShareId === id) {
        setAnalysis(JSON.parse(storedAnalysis));
        setImageBase64(storedImage);
        setLoading(false);
        return;
      }

      // Try loading from Supabase
      try {
        const { loadResult } = await import("../../lib/supabase");
        const result = await loadResult(id!);
        if (result) {
          setAnalysis(result.analysis);
          setImageBase64(result.imageUrl);
          setLoading(false);
          return;
        }
      } catch {
        // Supabase not available
      }

      setNotFound(true);
      setLoading(false);
    };

    load();
  }, [id]);

  if (loading) return <ProcessingPage message="Loading your CV..." />;

  if (notFound || !analysis) {
    return (
      <div style={{
        minHeight: "100vh",
        background: "#08080f",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 20,
        color: "#e8e8f0",
        textAlign: "center",
        padding: 24,
      }}>
        <div style={{ fontSize: 48 }}>👾</div>
        <h2 style={{ fontSize: 24, fontWeight: 700 }}>This CV has expired or doesn't exist</h2>
        <p style={{ color: "#8888aa" }}>The link might be broken, or the result wasn't saved.</p>
        <button
          onClick={() => navigate("/scan")}
          style={{
            padding: "12px 32px",
            borderRadius: 10,
            background: "#a855f7",
            color: "#fff",
            border: "none",
            cursor: "pointer",
            fontSize: 14,
          }}
        >
          Get your own reading
        </button>
      </div>
    );
  }

  return <CVCard analysis={analysis} imageBase64={imageBase64} shareId={id} />;
}
