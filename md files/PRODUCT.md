# PRODUCT.md — Audience, Voice, Positioning

> Read before designing or writing copy. Captures the brief once.

## What it is
A free tool that splits any song into stems (vocals, drums, bass, other) or removes vocals —
entirely in the browser.

## Who it's for
Musicians, producers, DJs, content creators, students, and karaoke makers who want quick stems
without uploading audio to a stranger's server or paying a subscription. Primary device: desktop.

## The core differentiator (lead with this)
**Your audio never leaves your device.** Processing happens 100% in the browser — no upload,
no account, no storage, no file tracking. This is something the big paid tools and the ad-heavy
free ones can't honestly claim. It's also why it can be free forever: there are no GPU bills.

## Honest positioning
Crowded space (moseca, UVR, vocalremover.org, lalal.ai, and a dozen clones). The angle is NOT
"better quality" — it runs the same SOTA model (htdemucs) as the paid tools. The angle is:
**free + private + clean.** Same quality, on your machine, no catch.

## Quality expectations (state these honestly in the UI)
- Stem split + vocal "Best" = htdemucs, identical to the server-based paid tools (same model).
  What's slower is processing time, not output quality.
- Dense mixes with heavy reverb/harmonies will bleed. That's the model's limit, not a bug.

## Speed/quality tiers for vocal removal (be transparent — don't hide the tradeoff)
The common "just remove the vocals" job can be slow on htdemucs. So vocal-remove mode offers a
choice, stated plainly — never a silent downgrade:
- **Best (htdemucs)** — default. SOTA quality, slower. Same as the paid tools.
- **Faster (lightweight 2-stem)** — ~3–8× faster, medium quality (more bleed on dense mixes).
  This is the tier that feels like CapCut / vocalremover.org's fast split. The user opts in.
Stem splitting has no tier — it's always htdemucs. We can still say "same model as the paid
tools" honestly, because that's the default and it's true; "Faster" is a labelled opt-in.

## Brand voice
Calm, technical, honest. No hype, no emoji, no fake scarcity. Talks to a smart user who already
knows what stems are. Confident understatement over salesmanship.

## Anti-audience moves (don't do)
- No fake "free trial" gating.
- No "studio quality" / "perfect separation" claims.
- No upsells, popups, or newsletter walls in v1.

## Maker
Built solo under H&M Works. Doubles as a portfolio-grade demonstration of client-side ML +
craft frontend.
