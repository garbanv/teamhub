---
name: TeamHub Marketing
description: Riso overprint zine for the TeamHub landing page; coral and indigo inks on cool white stock, violet where they overprint.
colors:
  paper: "#f4f6fb"
  paper-2: "#e9edf6"
  rule: "#cfd5e4"
  ink: "#14132b"
  ink-2: "#47465f"
  coral: "#ff6c5c"
  indigo: "#3d3bd4"
  violet: "#6a44cf"
  on-indigo: "#f4f6fb"
  on-indigo-2: "#c9ccf4"
typography:
  display:
    fontFamily: "Anybody, Hanken Grotesk, sans-serif"
    fontSize: "clamp(62px, 19vw, 290px)"
    fontWeight: 900
    lineHeight: 0.8
    letterSpacing: "-0.045em"
    fontVariation: "\"wdth\" 100"
  headline:
    fontFamily: "Anybody, Hanken Grotesk, sans-serif"
    fontSize: "clamp(2.5rem, 4.4vw, 4.4rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
    fontVariation: "\"wdth\" 92"
  headline-section:
    fontFamily: "Anybody, Hanken Grotesk, sans-serif"
    fontSize: "clamp(2.2rem, 4.6vw, 4.25rem)"
    fontWeight: 800
    lineHeight: 0.98
    letterSpacing: "-0.03em"
    fontVariation: "\"wdth\" 96"
  title:
    fontFamily: "Anybody, Hanken Grotesk, sans-serif"
    fontSize: "1.08rem"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.01em"
    fontVariation: "\"wdth\" 92"
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.55
  body-lede:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(1.1rem, 1.5vw, 1.3rem)"
    fontWeight: 400
    lineHeight: 1.55
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "0.01em"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, SF Mono, Menlo, monospace"
    fontSize: "0.78rem"
    fontWeight: 600
    lineHeight: 1
rounded:
  none: "0px"
  focus: "2px"
  phone: "22px"
spacing:
  gutter: "clamp(20px, 4vw, 56px)"
  max: "1320px"
  section: "clamp(64px, 8vw, 120px)"
  column-gap: "clamp(32px, 6vw, 96px)"
components:
  button-stamp:
    backgroundColor: "{colors.indigo}"
    textColor: "{colors.on-indigo}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.9em 1.35em"
  button-stamp-coral:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.9em 1.35em"
  button-stamp-paper:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.indigo}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "0.9em 1.35em"
  switch-segment:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "12px 18px"
  switch-segment-active:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.none}"
    padding: "12px 18px"
  keycap:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 18px 14px"
  keycap-down:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
  index-cell:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "16px 18px 18px"
  index-cell-shown:
    backgroundColor: "{colors.coral}"
    textColor: "{colors.ink}"
  terminal:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.on-indigo}"
    typography: "{typography.mono}"
    rounded: "{rounded.none}"
    padding: "20px 20px 24px"
---

# Design System: TeamHub Marketing

Scope: this file describes the visual world of the standalone marketing landing page (`src/index.html`) only. The TeamHub app UI is a separate operating surface with its own system and is not governed here.

## Overview

**Creative North Star: "The Riso Overprint Zine"**

The page is printed, not rendered. TeamHub's own coral and indigo are treated as two risograph inks laid on cool white stock; where the two inks overprint, the violet of the TeamHub mark appears. Every recurring device is a printing fact: a second ink pass sitting slightly out of register, staples holding a plate to the page, grain living inside flat ink fields, ink floods that bleed to the edge. Layout is a zine spread: an architectural wordmark cropped by the left edge, asymmetric copy-and-plate columns, and a dense numbered index.

Real product screenshots are the proof, and they are printed as plates: two duotone ink passes that arrive misregistered and slide into registration as the plate enters the viewport, then the full-colour screen lands on top. Motion is a single easing on ink layers; nothing bounces. Reduced motion shows everything already in register.

The world refuses the dark-glow SaaS hero with a browser-framed screenshot and the three-card feature grid. Corners are square, depth is ink offset rather than light, and the voice stays calm: big type, few colours, plain sentences.

**Key Characteristics:**
- Two inks (coral, indigo) plus their overprint (violet) on cool white stock; near-black text ink.
- Misregistration as the signature: offset second-ink passes on buttons, keycaps, terminal, plates and wordmark.
- Square corners everywhere except phone screenshots and the diagram circles.
- One variable-width grotesque (Anybody) for display, a plain sans (Hanken Grotesk) for reading, JetBrains Mono for keys, IDs and commands.
- Grain on ink fields only; screenshots stay clean.

## Colors

Two saturated inks and their overprint on a faintly blue white stock, with a deep blue-black for text.

### Primary
- **Press Indigo** (indigo): the primary ink. Primary stamp buttons, the self-host flood section, the right half of the overprinted wordmark, the indigo circle of the diagram, keycap under-ink, link hover, theme colour.

### Secondary
- **Riso Coral** (coral): the second ink. Secondary stamp buttons, the under-ink of indigo stamps, the coral bleed behind plates and the full-bleed whiteboard field, list bullets, focus outlines, text selection, and the "shown in a screenshot" cells of the capability index.

### Tertiary
- **Overprint Violet** (violet): appears only where coral and indigo overlap: the wordmark's overprint band and the diagram lens. Tuned toward the mark's violet rather than a literal multiply of the two inks.

### Neutral
- **Cool Stock** (paper): page background, paper-faced stamps, keycap faces, index cells, the copy button.
- **Stock Shade** (paper-2): hover fill on segmented switches; scrollbar track.
- **Rule Blue-Grey** (rule): hairline under the sticky header once it is stuck.
- **Text Ink** (ink): all headings and primary text, 2px structural outlines, the terminal body, the active switch segment, staples.
- **Soft Ink** (ink-2): body paragraphs, captions, nav links, mono IDs, roadmap dashes.
- **On Indigo** (on-indigo) and **On Indigo Soft** (on-indigo-2): text and secondary text inside the indigo flood and on indigo or violet ink.

### Named Rules
**The Two Inks Rule.** Colour comes from coral and indigo only. Violet is never applied freely; it exists only where the two inks overlap.

**The Coral Means Shown Rule.** In the capability index, a coral cell means the capability appears in a screenshot on this page, and the key says so. Do not use a coral fill there decoratively.

**The Clean Screen Rule.** Grain (multiply, 18% opacity) lives on ink fields: diagram circles and coral bleeds. Never on product screenshots.

## Typography

**Display Font:** Anybody, variable `wdth` 50–150 and weight 300–900 (with Hanken Grotesk, sans-serif)
**Body Font:** Hanken Grotesk 400–700 (with ui-sans-serif, system-ui)
**Label/Mono Font:** JetBrains Mono 400/600 (with ui-monospace, SF Mono, Menlo)

**Character:** A heavy, tightly tracked grotesque whose width axis is tuned per role, set against a calm, legible sans. The display face carries the poster; the sans carries the argument.

### Hierarchy
- **Display** (wordmark): TEAMHUB at architectural scale, coral, cropped by the left edge, with an indigo pass clipped to its right half and a violet overprint band. Opens and closes the page; it is decorative (`aria-hidden`).
- **Headline** (h1): the hero line, width 92.
- **Headline Section** (h2): section heads, width 96. Large spreads and the closing call step up to clamp(2.6rem, 6.4vw, 6rem) and clamp(2.6rem, 6vw, 5.5rem).
- **Title**: index cell names, roadmap items, self-host options (1.05–1.15rem, 800, width 92).
- **Body**: 18px base; section body clamp(1.05rem, 1.3vw, 1.2rem) in Soft Ink, max 46ch; lede max 34ch.
- **Label**: stamp buttons and switch segments, Hanken 700, 1rem/0.95rem, sentence case.
- **Mono**: index IDs (TH-1…), keycaps (700, 1.5rem), terminal (400, clamp(.82rem, 1.1vw, .95rem)/1.7), roadmap tags.

### Named Rules
**The Width Axis Rule.** Anybody's `wdth` is set per role: 100 for the wordmark, 96 for section heads, 92 for the hero line and titles, 90 in the diagram, 110 for the header brand. Tight tracking (-0.03em to -0.045em) on display sizes only.

**The Sentence Case Rule.** Headings, labels and buttons are sentence case; only the TEAMHUB wordmark is set in capitals.

## Layout

A centred column of min(100% minus two gutters, 1320px), with the gutter clamp(20px, 4vw, 56px). Sections breathe at clamp(64px, 8vw, 120px) block padding, tightened to clamp(24px, 3vw, 48px) between consecutive sections. Spreads are asymmetric two-column grids (4/8, 5/7, 5/6, 7/5) that alternate sides and collapse to one column at 900px. The wordmark breaks the column, pulled past the left gutter. The whiteboard spread floods a coral field edge to edge across the gutters. Phone screenshots step down in a staggered three-up row that becomes a horizontal scroll-snap strip below 640px. Below 700px, landscape screenshots crop to a 5:6 focal plate whose framing is set per plate by `--focus` (object-position).

## Elevation & Depth

There is no light and no blur shadow. Depth is a second ink pass printed out of register: a solid coral or indigo block offset down-right behind a face (5px on stamps, 6px on keycaps, 10px on the terminal). Interaction moves the passes: hover lifts the face and widens the offset; press closes it toward registration. The only translucency is the sticky header (paper at 88% with a 10px backdrop blur). Plates sit on two multiply-blended duotone passes offset diagonally (11px desktop, 7px mobile) that start further apart and slide into registration.

### Named Rules
**The Misregistration Rule.** Offset is always a solid second ink (coral or indigo), never a grey or ink-black drop shadow, and it settles toward registration on press or on entry.

## Shapes

Square corners throughout (0px). Structure is drawn with a 2px Text Ink line: the index grid, keycaps, switches, plate outlines, the roadmap top rule and the footer. Dashed 2px/1.5px Soft Ink lines mark what is not yet built (roadmap rows and "planned" tags). Exceptions: phone screenshots keep their 22px device radius, diagram inks are circles, and the focus outline carries a 2px radius. Staples are two small rotated ink bars (46 × 7px, -3° and 2°) clipped over the top edge of a landscape plate.

## Components

### Buttons
Stamped tabs: tactile, one ink face over a misregistered second ink.
- **Shape:** square (0px), padding 0.9em 1.35em; header variant 0.7em 1.05em at 0.9rem.
- **Primary (indigo):** indigo face, on-indigo text, coral under-ink offset 5px. Used for "View on GitHub" and other primary actions.
- **Coral:** coral face, ink text, indigo under-ink. Secondary action ("Self-host it").
- **Paper:** paper face, indigo text, coral under-ink. Tertiary action.
- **Hover / Active:** face lifts (-2px, -2px) while under-ink extends to 8px; press drops the face (+2px) and the under-ink closes to 1px. 0.5s on the shared ease.
- **Focus:** 3px coral outline, 3px offset.

### Segmented Switch
- **Style:** 2px ink border on paper, segments divided by 2px ink lines, Hanken 700 0.95rem, padding 12px 18px.
- **State:** hover fills Stock Shade; pressed (`aria-pressed`) inverts to ink with paper text. Switching re-prints the linked plate (passes separate, image swaps, passes re-register).

### Cards / Containers
- **Capability index:** an edge-to-edge grid of square cells (min 200px) ruled with 2px ink, paper fill, 16px 18px padding, min-height 128px, a mono ID top-right, a display title and a Soft Ink line. Hover lightens to white. Coral cells are the "shown in a screenshot" set, explained by a key swatch.
- **Self-host options:** borderless columns under a 1px translucent paper rule inside the indigo flood.

### Navigation
Sticky header 68px high, translucent paper with blur; a 1px rule appears once stuck. Brand in Anybody 800 width 110 with the mark at 30px. Nav links Hanken 600 0.95rem in Soft Ink, hover indigo; text links hide below 760px leaving the compact stamp.

### Printed Plate (signature)
The vessel for every product screenshot: white frame, full-colour screen with a 2px ink outline, two duotone passes (grayscale screen screened onto coral and onto indigo, multiplied) offset diagonally beneath, staples on landscape plates, optional coral grain bleed behind. Unprinted, the passes sit at roughly ±30px and the screen is hidden; on entry (25% visible) the passes slide into register over 1.1s and the screen fades in after 0.45s. Mobile crops to 5:6 using the per-plate `--focus`.

### Overprint Diagram (signature)
Two grained ink circles (coral left, indigo right) whose overlap is a violet lens. Circles slide in from ±14% and the lens prints after them. Labels in Anybody 800 width 90, sized with container units; the centre carries a ⌘K keycap and the shared-surface line.

### Keycaps
Square 2px-ink caps (min 128px) with a mono key (700, 1.5rem) and a Soft Ink caption, indigo under-ink offset 6px. Pressed (also by the real shortcut) the cap drops 5px, its face turns coral and the under-ink closes to 1px.

### Terminal
Ink body over a coral under-ink offset 10px; a mono title bar with a paper copy button (coral when copied); coral `$` prompts that are not selectable; comments in a muted blue-grey. Sits inside the indigo flood section.

## Do's and Don'ts

### Do:
- **Do** print colour as coral and indigo ink on cool stock (paper), with violet only where the two overlap.
- **Do** give every product screenshot the printed-plate treatment: duotone passes that slide into registration, a 2px ink outline, staples on landscape plates.
- **Do** express depth and press states as a solid second-ink offset that closes toward registration.
- **Do** keep corners square and draw structure with 2px Text Ink lines; use dashed lines only for roadmap or not-yet-shipped items.
- **Do** run every ink movement on the one easing (cubic-bezier(0.16, 1, 0.3, 1)) and show everything registered under reduced motion.
- **Do** tune Anybody's width axis per role and keep body copy in Hanken Grotesk at 46ch or less.

### Don't:
- **Don't** build the dark-glow SaaS hero with a browser-framed screenshot, or a three-card feature grid.
- **Don't** apply grain to product screenshots; grain belongs to ink fields.
- **Don't** use grey or black blurred drop shadows; offset is always a coloured ink pass.
- **Don't** fill index cells coral for emphasis; coral there means "shown in a screenshot on this page".
- **Don't** apply this world to the TeamHub app UI; it governs the marketing surface only.
