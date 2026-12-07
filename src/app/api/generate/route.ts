import { NextResponse } from "next/server";
import {
  generateReactionImage,
  sanitizeCue,
  validateCue,
} from "@/lib/generate";
import { rateLimit } from "@/lib/rate-limit";
import { REACTION_STYLES } from "@/lib/styles";

type Body = {
  cue?: string;
  styleId?: string;
};

export async function POST(request: Request) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "anonymous";

  const limited = rateLimit(`generate:${ip}`);
  if (!limited.ok) {
    return NextResponse.json(
      {
        error: `Slow down — try again in ${limited.retryAfterSec}s.`,
      },
      {
        status: 429,
        headers: { "Retry-After": String(limited.retryAfterSec) },
      },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const cue = sanitizeCue(body.cue ?? "");
  const validationError = validateCue(cue);
  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const styleId = REACTION_STYLES.some((style) => style.id === body.styleId)
    ? (body.styleId as string)
    : REACTION_STYLES[0].id;

  const result = await generateReactionImage(cue, styleId);

  return NextResponse.json({
    cue,
    styleId,
    imageUrl: result.imageUrl,
    source: result.source,
    createdAt: new Date().toISOString(),
  });
}
