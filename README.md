# Cue

**Describe a reaction in one sentence. Cue invents the meme that wasn’t in the GIF library.**

Cue is a reaction keyboard prototype: type the exact vibe you want to send in chat, get a custom meme image you can copy or save.

## Is this achievable?

Yes. The hard part is product distribution and latency, not whether the model can invent novel reactions.

| Slice | Feasibility | Notes |
| --- | --- | --- |
| Web composer (this repo) | Ready now | One-sentence cue → image → copy/save |
| Mobile keyboard extension | Achievable | iOS Custom Keyboard / Android IME calling the same API; platform review + pasteboard quirks |
| Static reaction images | Easy | Text-to-image or caption templates |
| True animated GIFs | Harder | Short video / img2vid / sprite loops; slower and costlier than stills |
| Chat integrations | Easy upside | Slack / Discord bots reuse the same generator |

### What has to be true for the product to work

1. **Latency under chat expectations** — GIF drawers feel instant. Cache popular cues, keep a fast caption fallback, and stream progress while the model runs.
2. **Taste, not just pixels** — Prompting + style presets matter more than raw model quality. People want *recognizable reaction energy*, not generic AI art.
3. **Distribution** — The winning surface is where replies happen: keyboard, iMessage/WhatsApp share sheet, Slack/Discord. A website alone is a demo.
4. **Cost control** — Cap generations, reuse near-duplicate cues, offer instant template mode by default when speed matters.
5. **Safety & policy** — Moderate prompts; avoid likeness / celebrity abuse; keep copyright risk in mind for branded meme formats.

### Sensible build path

1. **Now** — Web MVP that proves the loop (shipped here).
2. **Next** — Persist favorites, improve style packs, optional stronger model API.
3. **Then** — Ship as a share extension / keyboard that pastes into existing messengers.
4. **Later** — Short animated reactions once stills feel addictive.

## Run locally

```bash
npm install
npm run dev -- --port 4317
```

Open [http://localhost:4317](http://localhost:4317).

## How it works

1. Pick a style (absurd scene, classic caption, overdramatic, workplace).
2. Type one sentence, e.g. *“Me pretending I understood the meeting”*.
3. Cue calls `/api/generate`, which asks an image model for a square reaction.
4. If the model is slow or unavailable, Cue falls back to an instant caption graphic so the loop still completes.
5. Copy or download and paste into any chat.

No API key is required for the default path. Generation quality depends on the upstream image service; the caption fallback always works offline from the server’s perspective.
