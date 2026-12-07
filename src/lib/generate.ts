import { getStyle } from "@/lib/styles";

const MAX_PROMPT_LENGTH = 180;

const BLOCKED = [
  /\bchild\b/i,
  /\bkid\b/i,
  /\bminor\b/i,
  /\bnude\b/i,
  /\bnsfw\b/i,
  /\bporn\b/i,
  /\bkill\b/i,
  /\bsuicide\b/i,
];

export function sanitizeCue(raw: string): string {
  return raw.replace(/\s+/g, " ").trim().slice(0, MAX_PROMPT_LENGTH);
}

export function validateCue(cue: string): string | null {
  if (cue.length < 3) return "Describe the reaction in a short sentence.";
  if (cue.length > MAX_PROMPT_LENGTH) {
    return `Keep it under ${MAX_PROMPT_LENGTH} characters.`;
  }
  if (BLOCKED.some((pattern) => pattern.test(cue))) {
    return "That cue isn’t allowed. Try a different reaction.";
  }
  return null;
}

export function buildImagePrompt(cue: string, styleId: string): string {
  const style = getStyle(styleId);
  return `${style.promptPrefix}. Reaction idea: ${cue}. Square format, sharp, meme-ready, no logos, no readable tiny UI text.`;
}

function escapeXml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
}

function wrapLines(text: string, maxChars: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";

  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  return lines.slice(0, 4);
}

/** Instant fallback meme when the image model is unavailable. */
export function buildFallbackSvg(cue: string, styleId: string): string {
  const style = getStyle(styleId);
  const lines = wrapLines(cue.toUpperCase(), 22);
  const startY = 520 - (lines.length - 1) * 28;

  const lineNodes = lines
    .map((line, index) => {
      const y = startY + index * 56;
      return `<text x="512" y="${y}" text-anchor="middle" font-family="Impact, Haettenschweiler, Arial Black, sans-serif" font-size="44" fill="#fff" stroke="#111" stroke-width="10" paint-order="stroke" letter-spacing="1">${escapeXml(line)}</text>`;
    })
    .join("");

  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="1024" viewBox="0 0 1024 1024">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1c2430"/>
      <stop offset="55%" stop-color="#314153"/>
      <stop offset="100%" stop-color="#0f766e"/>
    </linearGradient>
    <radialGradient id="glow" cx="30%" cy="20%" r="70%">
      <stop offset="0%" stop-color="#d9f99d" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="#d9f99d" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="1024" height="1024" fill="url(#bg)"/>
  <rect width="1024" height="1024" fill="url(#glow)"/>
  <circle cx="760" cy="280" r="150" fill="#fbbf24" opacity="0.18"/>
  <path d="M180 720 C260 560, 420 540, 520 620 C620 700, 760 690, 860 560" fill="none" stroke="#ecfccb" stroke-width="18" stroke-linecap="round" opacity="0.7"/>
  <text x="64" y="96" font-family="ui-sans-serif, system-ui, sans-serif" font-size="28" fill="#ecfccb" opacity="0.9">${escapeXml(style.label.toUpperCase())}</text>
  ${lineNodes}
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

async function fetchModelImage(prompt: string): Promise<string> {
  const seed = Math.floor(Math.random() * 1_000_000);
  const upstream = new URL(
    "https://image.pollinations.ai/prompt/" + encodeURIComponent(prompt),
  );
  upstream.searchParams.set("width", "768");
  upstream.searchParams.set("height", "768");
  upstream.searchParams.set("nologo", "true");
  upstream.searchParams.set("model", "flux");
  upstream.searchParams.set("seed", String(seed));

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 28_000);

  try {
    const response = await fetch(upstream.toString(), {
      signal: controller.signal,
      headers: { Accept: "image/*" },
      cache: "no-store",
    });

    if (!response.ok) {
      throw new Error(`Upstream status ${response.status}`);
    }

    const contentType = response.headers.get("content-type") ?? "image/jpeg";
    if (!contentType.startsWith("image/")) {
      throw new Error("Upstream returned non-image");
    }

    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength < 1_000) {
      throw new Error("Upstream image too small");
    }

    return `data:${contentType};base64,${buffer.toString("base64")}`;
  } finally {
    clearTimeout(timeout);
  }
}

export async function generateReactionImage(
  cue: string,
  styleId: string,
): Promise<{ imageUrl: string; source: "model" | "fallback"; prompt: string }> {
  const prompt = buildImagePrompt(cue, styleId);

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      const imageUrl = await fetchModelImage(prompt);
      return { imageUrl, source: "model", prompt };
    } catch {
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 1200));
      }
    }
  }

  return {
    imageUrl: buildFallbackSvg(cue, styleId),
    source: "fallback",
    prompt,
  };
}
