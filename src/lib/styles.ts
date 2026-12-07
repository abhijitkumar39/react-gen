export type ReactionStyle = {
  id: string;
  label: string;
  hint: string;
  promptPrefix: string;
};

export const REACTION_STYLES: ReactionStyle[] = [
  {
    id: "absurd",
    label: "Absurd scene",
    hint: "Surreal one-panel comic energy",
    promptPrefix:
      "Internet reaction meme image, single clear subject, exaggerated facial expression, bold simple composition, high contrast, shareable chat reaction, no watermark, no UI chrome",
  },
  {
    id: "caption",
    label: "Classic caption",
    hint: "Impact-style punchline over a stock moment",
    promptPrefix:
      "Classic top-and-bottom caption meme photograph, clear readable space for text energy, stock photo vibe, high contrast, reaction meme, no watermark",
  },
  {
    id: "dramatic",
    label: "Overdramatic",
    hint: "Soap-opera intensity for tiny grievances",
    promptPrefix:
      "Cinematic overdramatic reaction still, theatrical lighting, intense emotion for a petty chat moment, meme-ready framing, no watermark",
  },
  {
    id: "office",
    label: "Workplace",
    hint: "Corporate polite panic",
    promptPrefix:
      "Workplace reaction meme, slightly awkward office energy, clean composition, expressive face or gesture, chat-ready square crop, no watermark",
  },
];

export function getStyle(id: string): ReactionStyle {
  return REACTION_STYLES.find((style) => style.id === id) ?? REACTION_STYLES[0];
}
