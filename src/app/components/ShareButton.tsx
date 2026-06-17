import { useState } from "react";
import { Share2, Copy, Check } from "lucide-react";

interface ShareButtonProps {
  shareId: string;
  archetypeTitle: string;
  primaryColor: string;
}

export function ShareButton({ shareId, archetypeTitle, primaryColor }: ShareButtonProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl = `${window.location.origin}/results/${shareId}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // fallback: select text
    }
  };

  const handleShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `I'm ${archetypeTitle} — Mugshot CV`,
          text: `The AI read my face and called me out. Find out your face archetype 👁️`,
          url: shareUrl,
        });
      } catch {
        handleCopy();
      }
    } else {
      handleCopy();
    }
  };

  return (
    <div className="flex flex-col items-center gap-3 w-full max-w-xs">
      <button
        onClick={handleShare}
        className="w-full py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-90 active:scale-95"
        style={{ background: primaryColor, color: "#fff" }}
      >
        <Share2 size={16} />
        Share my results
      </button>

      <button
        onClick={handleCopy}
        className="w-full py-3 px-6 rounded-xl flex items-center justify-center gap-2 transition-all hover:opacity-80"
        style={{
          background: "transparent",
          border: `1px solid ${primaryColor}55`,
          color: primaryColor,
          fontSize: 13,
        }}
      >
        {copied ? <Check size={14} /> : <Copy size={14} />}
        {copied ? "Copied!" : shareUrl.replace("https://", "")}
      </button>
    </div>
  );
}
