## Design Concept
This deck serves as a technical project audit and reporting tool, balancing diagnostic rigor with strategic clarity. Drawing upon Apple’s technical whitepapers for generous whitespace and structural clarity, combined with Muji’s functional use of semantic color, the design prioritizes information hierarchy over ornamentation. The color story actively rejects the neon-blue cliches of tech audits and the pastel cliches of beauty brands. Instead, it deploys a calm, earthy beauty-tech palette: a warm ivory background supports high-contrast deep plum typography, while sage and terracotta act as strictly semantic accents indicating system health (foundations vs. blockers). The typographic voice is crisp, modern, and highly legible, using a geometric sans-serif to project technical competence and organizational calm.

## Visual Language
- **Imagery:** Strictly none. The deck relies entirely on native typographic structuring, whitespace, and PPTD-constructed diagrams to communicate technical architecture and workflows, honoring the request for no decorative photography.
- **Containers:** Whitespace-first. Content is separated by generous margins and alignment rather than heavy bounding boxes. When grouping is necessary, use a subtle 1px border in muted plum (`#D2C9CE`) or a very faint tinted block (`bg-surface`) with sharp corners.
- **Icons:** Minimal line icons (2px stroke) in deep plum, used only to anchor section titles or diagram nodes. 
- **Dataviz:** Semantic diagramming is mandatory. Use `accent-sage` for operational components and completed foundations, `accent-terracotta` for blockers and disconnected nodes, and `primary` (deep plum) for active migration priorities. 
- **Motif:** A simple 3px high `primary` (deep plum) horizontal line, exactly 40px wide, placed in the top-left corner above the slide heading to establish a consistent reading anchor.

## Layout Directives
- **Global:** 60px margins on all sides; strict left-alignment for all text to emphasize technical reporting clarity; page numbers in the bottom right corner in `text-muted`.
- **Cover:** Title boldly left-aligned in the top half, with a stark 3px plum rule separating it from the summary text below.
- **Table of Contents:** Absent in outline; if needed, a horizontal flow diagram showing audit phases.
- **Section Dividers:** Sharp transition using `bg-surface` with a massive, left-aligned deep plum number and title.
- **Closing:** Replicates the cover structure, summarizing the final release gate metrics.

- **Slide map:**

| id | pattern | image | image layout | density |
|---|---|---|---|---|
| cover | title and summary left-aligned with subtle rule | none | none | low |
| current_state | architectural diagram of MVP foundations | none | none | medium |
| blockers | matrix or list of isolated system failures | none | none | medium |
| postgres_fix | sequential flow diagram of database validation steps | none | none | high |
| supabase_fix | structured checklist for URL and auth config | none | none | high |
| auth_orders | logic diagram mapping JWTs to customer records | none | none | medium |
| migration_priorities | phased timeline diagram from repair to workflows | none | none | high |
| release_gate | criteria grid with pass/fail threshold markers | none | none | medium |

## Design Tokens
- **Colors:**

| token | hex | usage |
|---|---|---|
| primary | #42273B | Headings, key borders, migration priorities, motif |
| text-body | #3B3638 | Main paragraph text and lists |
| text-muted | #6D6468 | Captions, footnotes, page numbers |
| bg-page | #F8F5F1 | Base canvas (warm ivory) |
| bg-surface | #EDE8E2 | Slightly darker ivory for structural blocks |
| accent-sage | #759275 | Completed foundations, success states, active flows |
| accent-sage-text | #566C56 | accent-sage for text under 24 px (added by the slides add-on: accent-sage is 2.81:1 on bg-surface) |
| accent-terracotta | #BA5A4D | Blockers, errors, missing credentials, disconnected nodes |
| accent-terracotta-text | #A64C40 | accent-terracotta for text under 24 px (added by the slides add-on: accent-terracotta is 3.70:1 on bg-surface) |

- **Text roles:**

| role | family | size (px) | applies_to |
|---|---|---|---|
| display | Plus Jakarta Sans | 48 | Cover title, major section numbers |
| heading | Plus Jakarta Sans | 32 | Slide titles, key verdicts |
| strong | Inter | 20 | Subheadings, bolded metrics, component labels |
| body | Inter | 18 | Regular text, bullet points, diagram text |
| caption | Inter | 14 | Footnotes, source links, page numbers |

## Guardrails
- **Forbidden:** No decorative stock photography or AI-generated beauty/tech imagery under any circumstances.
- **Forbidden:** Do not use blue or green for generic UI accents; all color must follow the semantic terracotta/sage/plum rules.
- **Forbidden:** No center-aligned body text or paragraphs; maintain strict left alignment for technical readability.
- **Forbidden:** No rounded corners on diagrams or shapes; use sharp geometry to reinforce the rigorous audit tone.
- **Size floors:** body ≥18px, caption ≥14px, diagram labels ≥14px.

## Color contrast
Checked by the slides add-on against the Colors table (WCAG contrast: text under 24 px — under 19 px at font-weight 700+ — needs 4.5:1; larger text and meaningful graphics need 3:1).
Adjusted for readable body-size text (already applied to the Colors table above): text-muted #82787C → #6D6468 (3.49:1 → 4.69:1 on bg-surface).
Text under 24 px uses only colors whose row says "any text" or the listed smaller-text variant (the -text rows added to the Colors table); card titles, subheads and labels under 24 px count as smaller text unless their font-weight is 700+. Keep the original accent hex for fills, lines, charts and large numerals.

| token | hex | lowest contrast on the deck's backgrounds | text use |
|---|---|---|---|
| primary | #42273B | 10.87:1 on bg-surface | any text |
| text-body | #3B3638 | 9.73:1 on bg-surface | any text |
| text-muted | #6D6468 | 4.69:1 on bg-surface | any text |
| accent-sage | #759275 | 2.81:1 on bg-surface | graphics and fills only; use #566C56 (accent-sage-text) for any text |
| accent-terracotta | #BA5A4D | 3.70:1 on bg-surface | large text (≥ 24 px, or ≥ 19 px at font-weight 700+) and graphics; use #A64C40 (accent-terracotta-text) for smaller text |
