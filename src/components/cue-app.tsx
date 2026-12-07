"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, Copy, Download, LoaderCircle, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { REACTION_STYLES } from "@/lib/styles";
import { cn } from "@/lib/utils";

type Reaction = {
  id: string;
  cue: string;
  styleId: string;
  imageUrl: string;
  source: "model" | "fallback";
  createdAt: string;
};

const EXAMPLES = [
  "Me pretending I understood the meeting",
  "When the group chat goes silent after my joke",
  "My brain at 3am rewriting a text I already sent",
  "HR discovering sarcasm exists",
];

export function CueApp() {
  const [cue, setCue] = useState("");
  const [styleId, setStyleId] = useState(REACTION_STYLES[0].id);
  const [reactions, setReactions] = useState<Reaction[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isPending, setIsPending] = useState(false);
  const feedRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    feedRef.current?.scrollTo({
      top: feedRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [reactions, isPending]);

  async function generate(nextCue = cue) {
    const trimmed = nextCue.trim();
    if (trimmed.length < 3 || isPending) return;

    setError(null);
    setCue("");
    setIsPending(true);

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ cue: trimmed, styleId }),
      });
      const data = (await response.json()) as {
        error?: string;
        cue?: string;
        styleId?: string;
        imageUrl?: string;
        source?: "model" | "fallback";
        createdAt?: string;
      };

      if (!response.ok || !data.imageUrl || !data.cue) {
        throw new Error(data.error || "Could not create that reaction.");
      }

      setReactions((prev) => [
        ...prev,
        {
          id: crypto.randomUUID(),
          cue: data.cue!,
          styleId: data.styleId || styleId,
          imageUrl: data.imageUrl!,
          source: data.source || "fallback",
          createdAt: data.createdAt || new Date().toISOString(),
        },
      ]);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Something went wrong generating.",
      );
      setCue(trimmed);
    } finally {
      setIsPending(false);
    }
  }

  async function copyImage(reaction: Reaction) {
    try {
      if (reaction.imageUrl.startsWith("data:image/svg")) {
        await navigator.clipboard.writeText(reaction.cue);
        setCopiedId(reaction.id);
        window.setTimeout(() => setCopiedId(null), 1600);
        return;
      }

      const response = await fetch(reaction.imageUrl);
      const blob = await response.blob();
      await navigator.clipboard.write([
        new ClipboardItem({ [blob.type]: blob }),
      ]);
      setCopiedId(reaction.id);
      window.setTimeout(() => setCopiedId(null), 1600);
    } catch {
      const anchor = document.createElement("a");
      anchor.href = reaction.imageUrl;
      anchor.download = `cue-${reaction.id}.png`;
      anchor.click();
    }
  }

  function downloadImage(reaction: Reaction) {
    const anchor = document.createElement("a");
    anchor.href = reaction.imageUrl;
    anchor.download = `cue-${reaction.id}.${reaction.source === "fallback" ? "svg" : "png"}`;
    anchor.click();
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden">
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top_left,rgba(217_249_157/0.45),transparent_42%),radial-gradient(ellipse_at_80%_10%,rgba(45_212_191/0.28),transparent_40%),linear-gradient(160deg,#f4f7f2_0%,#e8eef5_48%,#dce8e2_100%)]" />
        <div className="absolute inset-0 opacity-[0.35] [background-image:linear-gradient(rgba(15,23,42,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(15,23,42,0.04)_1px,transparent_1px)] [background-size:48px_48px]" />
      </div>

      <header className="mx-auto flex w-full max-w-3xl items-end justify-between px-4 pb-2 pt-6 sm:px-6 sm:pt-8">
        <div>
          <p className="font-[family-name:var(--font-display)] text-4xl font-bold tracking-tight text-slate-950 sm:text-5xl">
            Cue
          </p>
          <p className="mt-1 max-w-sm text-sm text-slate-600 sm:text-base">
            Describe the reaction. Your keyboard invents the meme.
          </p>
        </div>
        <p className="hidden text-right text-xs uppercase tracking-[0.18em] text-slate-500 sm:block">
          Reaction
          <br />
          keyboard
        </p>
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pb-4 sm:px-6">
        <div
          ref={feedRef}
          className="flex flex-1 flex-col gap-4 overflow-y-auto py-4"
          aria-live="polite"
        >
          {reactions.length === 0 && !isPending ? (
            <EmptyState
              onPick={(example) => {
                setCue(example);
                inputRef.current?.focus();
              }}
            />
          ) : null}

          {reactions.map((reaction, index) => (
            <article
              key={reaction.id}
              className="animate-in fade-in slide-in-from-bottom-3 fill-mode-both duration-500"
              style={{ animationDelay: `${Math.min(index, 3) * 40}ms` }}
            >
              <div className="mb-2 flex items-center justify-between gap-3">
                <p className="text-sm text-slate-700">{reaction.cue}</p>
                <span className="shrink-0 rounded-md bg-slate-950/5 px-2 py-1 text-[11px] uppercase tracking-wide text-slate-500">
                  {REACTION_STYLES.find((s) => s.id === reaction.styleId)?.label}
                </span>
              </div>
              <div className="overflow-hidden rounded-2xl border border-slate-950/10 bg-white/70 shadow-[0_20px_50px_-28px_rgba(15,23,42,0.45)] backdrop-blur">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={reaction.imageUrl}
                  alt={`Reaction for: ${reaction.cue}`}
                  className="aspect-square w-full object-cover"
                />
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={() => copyImage(reaction)}
                >
                  <Copy />
                  {copiedId === reaction.id ? "Copied" : "Copy"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => downloadImage(reaction)}
                >
                  <Download />
                  Save
                </Button>
                {reaction.source === "fallback" ? (
                  <span className="text-xs text-slate-500">
                    Instant caption fallback
                  </span>
                ) : null}
              </div>
            </article>
          ))}

          {isPending ? (
            <div className="animate-pulse rounded-2xl border border-dashed border-slate-950/15 bg-white/50 p-6">
              <div className="mb-3 flex items-center gap-2 text-sm text-slate-600">
                <LoaderCircle className="size-4 animate-spin" />
                Cooking a reaction that doesn’t exist in the GIF drawer…
              </div>
              <div className="aspect-square w-full rounded-xl bg-gradient-to-br from-lime-100 via-teal-50 to-slate-100" />
            </div>
          ) : null}
        </div>

        <section className="sticky bottom-3 rounded-[1.6rem] border border-slate-950/10 bg-white/85 p-3 shadow-[0_24px_60px_-30px_rgba(15,23,42,0.55)] backdrop-blur-xl sm:p-4">
          <div className="mb-3 flex gap-2 overflow-x-auto pb-1">
            {REACTION_STYLES.map((style) => (
              <button
                key={style.id}
                type="button"
                onClick={() => setStyleId(style.id)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all",
                  styleId === style.id
                    ? "bg-slate-950 text-lime-200 shadow-sm"
                    : "bg-slate-950/5 text-slate-600 hover:bg-slate-950/10",
                )}
              >
                {style.label}
              </button>
            ))}
          </div>

          <form
            className="flex items-end gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              generate();
            }}
          >
            <div className="relative flex-1">
              <Textarea
                ref={inputRef}
                value={cue}
                onChange={(event) => setCue(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    generate();
                  }
                }}
                placeholder="When the vibe check fails in public…"
                rows={2}
                maxLength={180}
                className="min-h-[68px] resize-none rounded-2xl border-slate-950/10 bg-slate-50/80 pr-12 text-base shadow-none"
              />
              <span className="pointer-events-none absolute bottom-2 right-3 text-[10px] text-slate-400">
                {cue.length}/180
              </span>
            </div>
            <Button
              type="submit"
              size="icon-lg"
              disabled={isPending || cue.trim().length < 3}
              className="size-12 rounded-2xl bg-lime-300 text-slate-950 hover:bg-lime-200"
              aria-label="Generate reaction"
            >
              {isPending ? (
                <LoaderCircle className="animate-spin" />
              ) : (
                <ArrowUp />
              )}
            </Button>
          </form>

          {error ? (
            <p className="mt-2 text-sm text-red-600" role="alert">
              {error}
            </p>
          ) : (
            <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
              <Sparkles className="size-3.5" />
              One sentence in. A reaction that wasn’t in the library out.
            </p>
          )}
        </section>
      </main>
    </div>
  );
}

function EmptyState({ onPick }: { onPick: (example: string) => void }) {
  return (
    <div className="flex flex-1 flex-col justify-center py-6">
      <div className="animate-in fade-in zoom-in-95 duration-700">
        <p className="font-[family-name:var(--font-display)] text-3xl leading-tight tracking-tight text-slate-950 sm:text-4xl">
          GIF libraries are finite.
          <span className="block text-teal-700">Your reactions aren’t.</span>
        </p>
        <p className="mt-3 max-w-md text-sm leading-relaxed text-slate-600 sm:text-base">
          Someone says something ridiculous. You describe the exact meme in one
          line. Cue builds it so you can paste it into the chat.
        </p>
      </div>

      <div className="mt-8 space-y-2">
        <p className="text-xs uppercase tracking-[0.16em] text-slate-500">
          Try a cue
        </p>
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => onPick(example)}
              className="rounded-full border border-slate-950/10 bg-white/70 px-3 py-2 text-left text-sm text-slate-700 transition hover:-translate-y-0.5 hover:border-teal-600/30 hover:bg-white"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
