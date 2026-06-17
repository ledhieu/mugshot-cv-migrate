import { FaceAnalysis } from "./archetypes";
import { projectId, publicAnonKey } from "/utils/supabase/info";

const SERVER_BASE = `https://${projectId}.supabase.co/functions/v1/make-server-0c8a876c`;

const headers = {
  "Content-Type": "application/json",
  Authorization: `Bearer ${publicAnonKey}`,
};

export async function saveResult(analysis: FaceAnalysis, imageBase64: string): Promise<string> {
  const id = crypto.randomUUID();

  const res = await fetch(`${SERVER_BASE}/results`, {
    method: "POST",
    headers,
    body: JSON.stringify({ id, analysis, imageBase64 }),
  });

  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Failed to save result: ${err}`);
  }

  return id;
}

export async function loadResult(id: string): Promise<{ analysis: FaceAnalysis; imageUrl: string } | null> {
  const res = await fetch(`${SERVER_BASE}/results/${id}`, { headers });

  if (!res.ok) return null;

  const data = await res.json();
  if (!data.analysis) return null;

  return {
    analysis: data.analysis as FaceAnalysis,
    imageUrl: data.imageBase64 as string,
  };
}
