# DESIGN.md — Visual System

> Read before any UI work. Impeccable can refine/formalize this via `/impeccable document`.
> Two registers live here: BRAND (landing) and PRODUCT (the tool). Always know which you're designing.

## Direction in one line
Editorial, typography-led, restrained. High craft, near-zero ornamentation.
The opposite of generated / templated UI.

## Reference sites (match the FEEL, not the layout)
- davidsenra.com — editorial restraint, confident type, whitespace
- cordia.studio — refined studio polish, intentional motion, muted palette
- leilahormozi.com — bold, clean personal-brand confidence

## The two registers
- **BRAND** (hero, about, footer): full editorial. Big display type, generous whitespace,
  slow intentional motion.
- **PRODUCT** (dropzone, processing, stems, download): same palette + type, but DENSE, FAST,
  FUNCTIONAL. Obvious states over elegance. The user came to do a job — don't slow them with
  whitespace or animation.
  - Mode selector (Stems vs Vocals+instrumental) and the vocal **Best/Faster** quality toggle
    both use the same compact segmented control (accent = selected). The Faster tier carries a
    one-line plain caption naming the tradeoff — never hype, never hidden. The quality toggle
    appears ONLY in vocal-remove mode.

## Color
- Background: near-black (#0A0A0A range) OR warm off-white (#F7F5F0 range) — pick ONE and commit.
- Foreground: high-contrast neutral.
- Exactly ONE accent color, used sparingly (active states + primary action only).
- No gradients on text or surfaces.

## Type
- Display / headings: a strong serif (editorial) OR a grotesque sans. One choice.
- UI / body: one clean sans.
- Two families max. Large, confident display sizes; comfortable body line-height.

## Spacing & layout
- 8px spacing scale (8 / 16 / 24 / 32 / 48 / 64 ...).
- Generous in BRAND, tight in PRODUCT.
- Strong vertical rhythm; align to a grid.

## Motion
- Transitions only (state changes, reveals). 150–300ms, ease-out.
- No decorative or looping animation. No parallax gimmicks.

## Anti-references (NEVER ship — Impeccable's detector will flag these)
- Purple/blue gradients, gradient text
- Glassmorphism / frosted-blur cards
- Emoji in headings
- Generic "AI-palette" rainbow accents
- Side-stripe-border cards, drop-shadow overload
- Hype copy ("Boost your productivity!", "Supercharge...")

## UI copy tone
Calm, plain, confident. Say what the tool does. No exclamation marks.
"Separate vocals" — not "Magically extract vocals with AI! ✨".
