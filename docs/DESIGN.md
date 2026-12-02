# Design notes

What this interface is, in the rules it follows, and — just as important — the
places it deliberately breaks a generic rule. Written so that the next person
(or the next agent) does not "fix" a decision back into a defect.

## The law

- **The palette is a set of named pigments.** Since 2.31.0 the landing page is
  painted, so colour is allowed — but only the pigments declared once in `:root`:
  warm sumi black, washi cream, paper, ochre, moss, and one vermilion seal.
  `tests/landing.test.mjs` fails if any hex outside a pigment declaration is a
  literal rather than a `var()`, and if any translucent wash is neither neutral
  nor one of those pigments. The app shell (`styles-premium.css`) stays neutral
  grey, because it sits behind a student's work rather than beside a painting.
  The reading pages share the landing page's five core pigments, and a test
  compares the two stylesheets token by token so the halves cannot drift.
- **Square corners, hairline rules.** No `border-radius` in the landing page or
  the premium shell; cards share a single 1px border instead of casting a
  shadow. Depth is a line, not a blur.
- **One grey floor for text.** Body copy on `#080808` uses `#8a8a8a` or lighter
  (5.80:1). `#5f5f5f` (3.14:1) and `#6f6f6f` (3.99:1) were removed in 2.23.0.
- **One size floor.** Nothing functional is set below 11px, including the mono
  labels, the index numbers and the legal fine print.
- **Motion is a courtesy, never a claim.** *Changed in 2.31.0 at the user's
  request — "where are the animations" — from "nothing loops" to a named
  allowance.* Three decorative layers may loop, and only these three: the hero
  painting drifting, the mist crossing it, the dust rising. None of them carries a
  word. Everything that carries type either enters once (and finishes) or is
  driven by the reader's own scroll, so it cannot run ahead of them. The
  reduced-motion block stops all of it and restores every element that starts
  hidden, so a reader who dislikes motion sees the whole page rather than an
  empty hero. A test reads the allowlist out of the stylesheet rather than
  keeping a second copy of it, and fails if anything else ever loops.
- **No JavaScript on the landing page.** `/welcome` is a document: no script
  tag, no host but this one, and it must still read correctly with CSS motion
  switched off.
- **No accent bar down one side of a card.** A thick `border-left` in a colour
  is the most recognisable generated-UI tell there is. Meaning is carried by a
  tinted surface, a full hairline box, or the colour of the text.
- **No glow.** No zero-offset shadow with a blur on a coloured value, no
  chromatic radial wash behind type. Elevation is a line, not a light.
- **No decorative field.** No repeating-gradient stripes and no tiled
  two-axis grid background: if a surface needs structure, draw it with real
  borders.
- **Pro Mode is drawn in ink.** The easter-egg boot keeps its scan, reticle and
  letter beats in white on black; it is not a neon HUD.
- **A link says where it goes.** No `↗` glued to the end of a link or a button,
  and no arrow standing in for a label. The words carry the meaning; the arrow
  was decoration that meant "external" on some links and "go" on others, which
  means it meant nothing. A test fails on the glyph.
- **Labels are not shouted.** All-caps is a property of the display voice — the
  landing title, the three section headings, the closing line — and nothing
  else. Eyebrows above content (`LOCAL ENGINE`, `VERIFY`, `YOUR STUDY SPACE`)
  were sentence case or gone, and a test reads the stylesheet and fails if
  `text-transform: uppercase` appears on any other selector.
- **Monospace is for numerals.** Folios, list indexes, the page number on the
  specimen plate. Not for small data labels, not for tags, not for emphasis.
- **No element enters the way another one does.** One fade-and-rise, copied onto
  every block with a delay, is the signature of a page that was assembled rather
  than designed. The hero sets its three lines three ways and turns the plate in
  perspective; a margin rule inks itself down; a drawing draws itself. A test
  fails if two hero elements ever share an entrance again.
- **Movement comes from the material.** The vocabulary of this page is ink,
  paper and brush. So the motion is a press laying type down, a sheet being
  turned, a stroke being drawn, a seal being stamped, paint washing across a
  plate, and a room breathing while you look at it. Never parallax on text, never
  stripes, never glow. If a movement could belong to any other site, it does not
  belong here.
- **A picture is a plate, not a hero image.** Four paintings were made for this
  page, and they are used as printed plates: the library at dusk behind the
  opening, the open book with the brush in its gutter beside the claim, a band of
  sumi ink between the painted half and the paper half, and the lantern room the
  page closes in. Every plate is local, WebP, inside a 520KB budget for all four,
  precached by the worker, and described in its alt text. `tests/painted.test.mjs`
  fails if one is missing from the cache, oversized, mislabelled or fetching
  from another host.
- **Text is never set directly on a painting.** The hero puts a wash of ink
  between the plate and the type and sets the type above both; the closing room
  gets the same wash. The inks used there are checked against 4.5:1 in the test,
  computed from the tokens, so a repaint cannot quietly dim the body copy.

Those five, the size floor, the grey floor and the "nothing loops" rule are
asserted in `tests/design-rules.test.mjs`, so they survive the audit tool being
uninstalled.

## The painted edition (2.31.0)

The site proposes a book, so the last release painted the book. Four plates were
made for it in the register of an ink-and-gouache background painting — a school
library at dusk, an open textbook with the brush still in the gutter, a sweep of
sumi ink, and a lantern-lit reading room — and the page now alternates between
two worlds: a painted one where the app is explained, and a paper one where the
reader is being taught.

The type did not change. The headlines are still set in one voice, the body is
still one measure, the folios still sit in the margin, and the corners are still
square. What changed is what is behind them: paper cream instead of black on the
language board, the proof and the writing; a page of paper instead of a dark card
for the specimen answer, lying a degree off square on the table with a vermilion
seal pressed into the painting beside it. The brush strokes under the section
headings and the ensō behind the plate are inline SVG drawn in `currentColor`, so
they take the section's own ink and cost no request.

The app got the same opening and nothing more: a strip of the library fades into
the first screen and leaves as soon as a conversation starts. A student opening
the app to ask a question is not watching a film.

## Glass Morphism, the default (2.34.0)

Eighteen paintings shipped and the app still looked the same on a school tablet,
because the default was the one theme that is *not* painted. The correction was not
to pick a painting as the default — it was to give the site a look that could be
the default: **Glass Morphism**, which is made of light, not of a photograph.

Then the same thing happened one level down. The glass theme was built for a dark
screen, and a dark default in a classroom reads as a phone at night. 2.34.0 repaints
the theme in daylight — pink, sand, turquoise and peach — and adds three painted
rooms that are light enough to sit beside it, so the default is no longer the only
light thing in a set of night rooms.

### Why it is built from gradients

A glass interface needs something colourful behind it to be frosted *over*. That
could have been a photograph, but a photograph is the one thing a low-end phone
cannot afford on its first screen: 40-120KB before a single word is legible. The
fields are painted by the browser instead — four `radial-gradient`s on one fixed
layer, drifting with a compositor transform. The default screen makes **no image
request at all**, and the whole theme is 9KB of CSS.

### The numbers, and why they are numbers

- **60%** the base, `#fdf7f2`; **30%** the four fields at 44–62%; **10%** the lagoon
  teal accent, `#0b726b`, which only ever marks something live — the send button,
  the active tab.
- **The sheet is 58% white.** Not a mood: it is the lightest sheet at which the ink
  still clears **7:1** composited over the *strongest* field, and the accent still
  clears 4.5:1 there. Measured worst case: ink **12.9:1**, muted **6.1:1**, accent
  **4.9:1**. `tests/glass.test.mjs` recomposites all four fields and fails if a
  thinner sheet reads worse without saying so.
- **Blur 8px, saturation 180%, brightness 1.06.** A 24px blur turned the pastels grey; the
  refraction lens is what makes it glass, and the blur is only a safety net under
  the type (2px, the glasswork value, is unreadable where the lens is unavailable).
  Saturation is what makes frosted glass read as
  glass rather than as fog: it concentrates the colour behind it.
- **A light page needs a darker accent, not a brighter one.** White on `#0b726b` is
  **5.78:1**; the first candidate, `#0f8b83`, was 3.92:1 on the page and was
  rejected by the test, not by taste.

### The wall: one painted classroom, full screen

The theme used to draw its own background — four radial fields on a cream page —
and then stood in front of a set of 1280×714 *plates*: pictures made to sit behind
a panel, with a cream paper margin. Both were the same mistake. A gradient has no
detail to bend, and a plate stretched across a screen is a blank wall with a
margin, so the glass had nothing to work with and the theme read as frosted
plastic. **The wall is now one illustration, painted for this project** — a
sunlit classroom with tall windows, a blackboard, wooden desks, a monstera and
dust in the light — and everything above it is thin enough to see it through:

    wall      assets/walls/study-afternoon-{wide,tall}.{avif,webp}
    wash      four pastel fields at 26%          (--tg-wash-1..4)
    veil      20% warm white                     (--tg-veil)
    light     a soft source from above, and the grain
    sheet     --tg-tint at 34%, blur 8px, saturate 180%, plus the rim lens

`tools/optimise-walls.mjs` encodes two framings from the masters — 1920×1080 for a
desktop, 1080×1920 for a phone — because `cover` on a 16:9 painting crops a tall
screen down to its middle third and throws the composition away. The page carries
the wall as a `<picture>` with media-query sources, so only one file is fetched
(90 KB AVIF wide, 103 KB AVIF tall; 162 KB and 181 KB WebP). Both are inside a
220 KB wall budget and the 555-file offline cache.

**It fills the viewport on every screen.** The layer is `position: fixed;
inset: 0; width: 100%; height: 100%; min-height: 100dvh` with `object-fit:
cover`. The previous version used `inset: -7%; width: 100%; height: 100%`, which
looks like a full-screen layer and is not one: with `width` and `height` set,
`right` and `bottom` are ignored, so it covered only the top-left 93% and left a
cream band down the right and the bottom — worst on a phone, where that band was
most of the screen.

`tools/backdrop-report.mjs` composites the whole stack **pixel by pixel** over the
wall's darkest pixel and writes `assets/walls/study-afternoon.backdrop.json`:

| | through the sheet | floor |
| --- | --- | --- |
| ink | **7.2:1** | 7:1 |
| muted ink | **5.3:1** | 4.5:1 |
| accent | **5.4:1** | 4.5:1 |
| ink straight on the wall | **1.3:1** | — |

That last row is why every screen of text sits on a sheet: nothing readable is
placed directly on a painting this detailed.

**The sheet is white at 34%, not 58%.** A 58% tint over a light painting renders
a panel about 85% white — opaque paper, with the room visible only in the margins,
which is exactly how the theme read before this pass. 34% (plus a 30%-to-2%
highlight gradient, which used to peak at 78% and was a second coat of white) lets
the blackboard, the plant and the window frames be read *through* the pane. The
inks pay for the thinner sheet: ink `#221b28`, secondary `#3a323f`, and an accent
`#063a35` taken from the blackboard shadows — one step above pure black, so white
on a filled button is 12.6:1.

**There is one wall, not a picker.** An earlier version offered four room
swatches; they were nearly identical pastels under the same veil, so tapping one
changed almost nothing on screen — a control that does nothing is worse than no
control. The room is the design.

### The drawer

The menu had a real bug: `.app-menu-scroll` was a flex child with
`overflow: auto` and no `min-height: 0`, so instead of scrolling it grew to its
content and pushed the footer out of the panel. Everything below the fold was
unreachable, which is what "the menu is not scrollable" meant. Three declarations
fix it (`flex: 1 1 auto; min-height: 0; overflow-y: auto`), the head and foot are
pinned ends, and the drawer is now a glass sheet over a 2px-blurred scrim rather
than an opaque wall in a second palette.

### The four layers a sheet is made of

1. the tint, at 34% warm white (`#fffaf6`) — thin enough to see the room through,
   thick enough that the ink still clears 7:1 over the wall's darkest pixel;
2. `backdrop-filter: blur(8px) saturate(180%)` plus the `--glass-lens` refraction, which is the glass itself;
3. `inset 0 1px 0 #fff` — the lit top edge, the single line that stops a
   translucent box reading as a flat rectangle;
4. a specular band that crosses the sheet once on hover **or keyboard focus**.

The loops are gone: the 18-second sheen that used to cross the sidebar and the
composer, and the 46vmax conic flare that rotated behind the drawer. On a painting
that already has a window and a warm floor they read as a smudge on the glass, and
the login screen — which is the reference — has neither.

### The gate is the house style (2.46.0)

The login screen was the only screen that looked right, and the reason turned out
to be geometric. `styles-identity.css` squares the *controls* it enumerates
(buttons, inputs, the gate panel, the command palette), while the glass layer
rounded everything it did not enumerate: 18px sheets, a 26px sidebar slab, a 26px
drawer, a pill top bar, 12–14px menu rows and fields. So the first screen and the
app behind it were two products, and the menu the reader was looking at was curved
while the panel above it was not.

The gate won. Three rules now hold everywhere in the glass theme:

1. **No radius.** `--tg-r-sheet`, `--tg-r-slab` and `--tg-r-control` are `0`, and
   `--tg-r-pill` survives only for things that are genuinely circular — a status
   dot, an avatar, a switch, a scrollbar thumb. `tests/glass.test.mjs` fails on any
   other radius, and the superellipse `corner-shape` went with the radius it was
   drawn on.
2. **Ruled, not floating.** The 14px frame around the app is gone. The sidebar is a
   column with a hairline down its edge, the top bar is a strip with a hairline
   under it, the composer ends the page instead of hovering over it, and the drawer
   is a panel with a rule on the edge it opens on. Shadows that a 1px line can do
   better are removed.
3. **Ink is the action.** The filled button is `#221b28` on porcelain — as it is on
   the gate — not a second teal gradient. Teal stays the accent: links, the citation
   rule, the tab you are on. White on ink is 15:1.

The current row in the sidebar and the drawer is the *lit* one (a white sheet at
62%, ink, bold), not a coloured bar down its side: a thick side bar is the most
recognisable generated-UI tell, and `tests/design-rules.test.mjs` already forbids
it.

### Small print never sits on the painting

Measured over the wall at the worst pixel (`tools/backdrop-report.mjs`): ink
4.5:1, muted 3.3:1. So a 12.5px muted caption on the painting is below AA, which
is exactly what the login screen's "Guest progress stays in this browser" was —
and it was worse than it looked, because that block was *outside* the panel
entirely. The fixes:

- the guest path moved inside the panel, so it is read through the sheet
  (ink 7.2:1, muted 5.3:1);
- the footer, which cannot live in the panel, is a tinted strip with a hairline;
- inside a sheet, small print uses `--p-ink-2` rather than `--p-muted`, because at
  12px a colour that only just passes reads as grey;
- what is left on the painting — the headline, its paragraph, the feature line —
  is ink, never the quiet grey.

### The tile, and the content that was still on the wall (2.46.0)

Two field reports, one cause. "The transparent things aren't refracting light" and
"put the remaining contents on them" were describing the same gap: the panels were
relying on a Chromium-only SVG lens to look like glass, and ten of the eleven
screens still opened with their own name sitting straight on the painting.

**The tile is now the material, and the lens is the enhancement.** A pane carries
three static parts, so it reads as glass in every browser and in cheap mode:

1. a diagonal reflection across the top-left at 34% falling to nothing by 42% —
   the light a window catches whether or not anything moves behind it;
2. a full 1px inner ring, so the edge is a *cut* edge rather than a fade;
3. a 2px inner shade along the bottom edge, which is what gives a translucent
   rectangle a thickness.

The lens is still there and is now much stronger: a 38px rim (was 26), sampled
1.3 rim widths in (was 1.05), with a 26% colour split (was 12%). It is applied to
`.section-toolbar`, `.premium-hero`, `.page-head` and `.exam-panel` as well as the
sheets, so the surfaces that carry a screen's own name can bend light too.

**What moved onto a tile:** every `.section-toolbar` (the eyebrow, the screen name
and its one line of explanation — the single largest piece of loose text in the
app), a screen's own paragraphs (`.view > p`: the library rights note, the code
screen's footer), the settings rail, and the assistant's answers. The student's
own message stays solid ink — it is a person's words, not a surface — and the
answer is glass, because it is something the app wrote on top of the room.

### The Ask screen fills the window

The greeting and the conversation were both capped at 820px in `styles-next.css`,
so on a laptop the Ask screen was a column with 300px of painting down each side.
The glass layer lifts both caps (it out-specifies that sheet with the
`data-style` attribute, because it is loaded *before* it). What stays narrow is the
reading: `.message-body` keeps `--vn-measure`, because a 1400px line of prose is a
worse failure than a narrow one. The question box is a docked bar on the bottom
edge, not a floating slab.

### The intro is the gate

The last screen of the old design was the first one anybody saw: an opaque
`#080808` page with a white button, drawn before the glass theme existed. It is now
the same page as the login screen — the painting runs behind it, the copy sits on
one tall pane with the same rim, the rules are hairlines, and **Enter study space**
is the gate's button: ink on porcelain, square, same arrow. Behaviour is untouched;
`js/boot.js` still shows it, skips it and remembers the choice.

### Two bugs the painting was hiding (2.46.0)

The tile work in 2.46.0 was right and still looked wrong, because two things under
it were broken in ways no screenshot of a panel can show.

**The room had no wash.** `body.premium-ui::after` mixes four pastel fields, a warm
veil, a light from above and the paper grain into one `background`. It referred to
`--tg-wash-1…4` and no sheet in the project ever defined them. A custom property
with no fallback inside `var()` does not degrade to "no colour": it makes the whole
declaration **invalid at computed-value time**, so the browser dropped the entire
layer. The room was the raw painting — no fields, no veil, no grain — which is what
"the transparent things aren't refracting light" was looking at. The four values
are now declared from `GLASS_THEME.aurora` at the theme's own 26%, and
`tests/glass.test.mjs` fails if this sheet ever reads a token no sheet defines.

**The Ask screen painted over the room.** `styles-next.css` pins that view with
`position: fixed` and gives it `background: var(--vn-canvas)` — the opaque cream.
The `.view { background: transparent }` rule in this layer could never win, because
an id out-specifies a class. So the app's home screen was a solid slab in front of
the painting and every tile on it was glass in front of a flat wall. The id is named
here now, at the same weight, and the question box — which ended the page with a
gradient to the same cream — is a tile too.

The lesson is in the ordering: a lens, a rim and a dispersion are worth nothing
without something behind them to bend.

### The tour goes to the screen it describes

The first-run card had rotted into fiction: it promised "five blocks: explain a
concept, quiz me, my viva is coming up…" on a screen whose goal blocks had been
removed, and offered six named styles the picker no longer had. A tour that
describes a different product is worse than no tour, because it is the first thing
somebody reads.

It is eight steps now, one per screen, and each one *navigates* — "look at the
Library" while the app shows something else is the other half of the same mistake.
The card stays a card: square, on a tile, outlined target in the accent, no scrim,
`aria-modal="false"`, a square per step, a Back that starts disabled, Enter on the
focused button to advance, arrow keys to walk, Escape to put it away, and **T** or
the menu to bring it back. Every step's screen and selector is resolved against the
real `index.html` by `tests/tour.test.mjs`, and the copy is checked for the ghost
features and for counts that drift.

### Reading paper, and a box that cannot move (2.46.0)

**"The AI answers are too hard to see."** The ink was never the problem. In
`styles-identity.css`, the `max-width: 760px` block set
`.message.assistant .message-body { background: transparent }` — so on every
phone, and on any laptop window dragged narrower than 760px, the answer had **no
tile at all** and its type sat straight on the painting. That is the 1.26:1 worst
case in `assets/walls/study-afternoon.backdrop.json`, which is why the complaint
was "hard to see" and not "I don't like that colour".

An answer is now **reading paper** (84%), not a chrome pane (34%): warm white, a
hairline edge, the same lens, and one step up in type (16px / 1.75, 15.5 on a
phone) with the measure kept. The guarantee is arithmetic and independent of the
painting — white at 84% over the darkest possible pixel (pure black) still leaves
ink at 11:1 and muted at 8:1, so an answer is readable in *any* room, not just
this one. The phone override is answered with the `data-style` attribute on the
same chain, so load order can never decide it again. The question stays solid ink:
a person's words are not a surface.

**"Pin the type box on the bottom."** It was docked — to the bottom of a view that
was 60px taller than the visible screen. The phone tab bar is `position: fixed;
bottom: 0; z-index: 60`; the Ask view is `z-index: 1`. So the composer's last 60px,
send button included, sat *behind* the bar on every phone.

The Ask screen is now a **grid of five named rows** — painted band, greeting, glass
kit, conversation, box — and the box is a row of its own, a direct child of the
screen rather than the tail of a scrolling column. A row is at the bottom whatever
the conversation above it is doing: empty, one answer, or a long one being written.
The view's height is `--vn-viewport-height` minus `--vn-tabbar` (60px plus the
phone's safe area), so "the bottom" is the visible bottom edge and not the window's.
Every child is placed by name, because a child with no area is auto-placed into an
implicit row — which would have looked almost right, and taken its height out of
the conversation.

The bar itself is on the same paper as the answers, with one hairline where it
stops and the field as a field inside it rather than a translucent button floating
in a translucent bar.

### The glass kit: two components, not a repaint

The material above is only interesting if the interface has furniture made of it.
The glass theme carries one control surface of its own (`styles-glass.css` §10),
hidden on every other theme:

- **`.gg-seg`** — a segmented control on the Ask screen. The rail is a frosted,
  lensed bar; the selected item is a white lens with a lit top edge, a shadow
  *under* it and a 14px accent tick, so the selection reads as a physical slider
  rather than a coloured button. It is navigation, not decoration: each item
  carries a `data-view` and the handler calls the same `setView()` the sidebar
  uses, so there is one definition of which screen is open, and `setView()` marks
  the item `aria-current="page"` like every other nav control.
- **`.gg-stats`** — three tiles: paintings, languages, trackers. The numbers are
  checked against `assets/paint/manifest.json` and `SUPPORTED_LANGUAGES` by
  `tests/glass.test.mjs`, so a tile cannot quietly drift away from the release.
  The tiles get the tint and the rim but **not** the lens: each
  `var(--glass-lens)` is a separate SVG displacement filter, and three small tiles
  are not worth three of them.

Lite mode paints the kit flat (no blur, no shadow stack, one inset border) and a
phone stacks the rail above the tiles.

### The three daylight rooms

A painting is only a theme here if its colours can be a page: near 60/30/10, a
dominant tone light enough that dark ink sits on it at 7:1, and an accent that is
either a pigment already in the plate or that pigment taken *down*. Measured:

| theme | plate | dominant / secondary / accent | page | accent |
| --- | --- | --- | --- | --- |
| blush | `blush-hall` | 48.8 / 44.9 / 6.3 | `#fdf4ee` | `#17635a` (6.52:1) |
| sand | `sand-desk` | 70.5 / 20.9 / 8.6 | `#fdf8f1` | `#725729` (6.39:1) |
| mint | `mint-class` | 67.0 / 22.5 / 10.5 | `#f8fdfa` | `#6f4f22` (7.25:1) |

On a light plate the accent is the same pigment **deepened**, which is why
`PAINTED_THEMES` carries `accentSource: "deep"` and the test checks **hue distance**
(≤26°) rather than ΔE: ΔE cannot tell a shade from a stranger.

### The cheap mode is part of the design

Blur is a per-panel GPU pass, and that is the whole cost of this theme. `data-lite`
is set from the device (≤4 cores, ≤4GB, or a metered connection) and it cuts the
blur to 8px, raises the tint to 80% so the sheets stay opaque enough to read on
without the blur carrying them, and stops every animation. A phone in Guntur gets the idea of glass
without the bill for it.

### The paintings stay, and they got faster

Ninety-six encodings of twenty-four paintings: a canonical 1280px WebP for a
full-bleed theme, a 640px AVIF/WebP pair for a gallery tile, and a placeholder
colour per plate so a tile never flashes an empty box. AVIF is served first —
roughly 40% smaller than WebP at the same quality — and the whole set is inside a
measured budget, so "add a painting" cannot quietly make the site slower. The
canonical set is **997KB** (606KB of it AVIF); the tiles are **373KB** as WebP and
**261KB** as AVIF, which is about 11KB per tile on a phone.

And every one of the twenty-four is on the landing page, because a painting that
exists only in `assets/` is a painting nobody sees: eleven as room tiles (glass has
no plate), nine framed as pictures, five hung as the accents worn inside the night
rooms. `tests/painted-themes.test.mjs` fails if a plate on disk is on neither a
theme nor the page.

**Minimal** is still a style, and so is **Legacy**; neither was removed. Glass is
simply what a device that has never chosen now opens on.

## The painted edition, twelve plates (2.32.0)

2.31.0 proved the idea with four plates. 2.32.0 makes it the system: **twelve**
painted backgrounds, twelve measured palettes, seven of them full themes in
Settings, and the four-plate look kept intact as the theme called **Legacy**.

### A plate is either a ground or a picture, and the measurement decides

The first genuine design problem was not generating pictures, it was deciding
which ones may sit under text. Colour theory answers it if the answer is allowed
to be a number. `tools/palette-report.mjs` decodes each WebP with Magick, converts
pixels to CIELAB and runs a deterministic k-means to get three roles — dominant,
secondary, accent — then reports the share each one holds.

By the 60-30-10 rule a ground may carry an interface only if its measured share is
within tolerance of 60 / 30 / 10 (±8 / ±8 / ±5, applied by `balance()` in
`js/colour.js`). The measurements split the set cleanly:

| Plate | Dominant / secondary / accent | Verdict |
| --- | --- | --- |
| rain-window | 59.5 / 32.3 / 8.2 | ground — the reference case |
| book-stair | 67.3 / 24.4 / 8.3 | ground |
| paper-night | 67.8 / 20.4 / 11.8 | ground (Legacy) |
| aurora-teal | 71.2 / 20.4 / 8.5 | ground |
| ember-rose | 73.0 / 15.5 / 11.6 | ground |
| moss-hall | 74.2 / 16.4 / 9.4 | ground |
| indigo-shelf | 64.8 / 19.7 / 15.5 | ground |
| brush-band | 70.0 / 20.4 / 9.6 | accent plate |
| library-dusk | 46.1 / 28.3 / 25.5 | accent plate |
| dawn-desk | 51.4 / 27.2 / 21.4 | accent plate |
| frost-glass | 46.4 / 35.9 / 17.8 | accent plate |
| open-book | 44.4 / 43.0 / 12.5 | accent plate |

That is not a taste judgement: a plate at 46 / 36 / 18 has no dominant field for
type to sit in, so it is hung as a framed picture instead — a full-bleed section
with no interface text over it. The distinction is asserted in
`tests/painted-themes.test.mjs`, which fails if a theme claims a ground it cannot
measure.

### A theme's colours are the plate's colours

Every theme value is derived, not chosen. For each ground plate the script takes
the dominant tone, scales it down in linear light until lightness is at most 16
(the page), takes the mid-tone with the *same hue* (within 1°) and less light for
the panel, and lifts the accent until it is the most chromatic of the three.
Ink is the plate's own cream, checked at 8.6:1 against the page. Then the glass
alpha is the smallest value at which ink still clears 4.6:1 when the panel tint is
composited over *every* role in the plate — the worst case, not the average.

The two exceptions are documented in `js/theme-paint.js` with an `accentSource`
field rather than a comment nobody reads. **Legacy** takes its accent from the
house seal (`#b23a29`, lifted to ΔE 14.7 so it reads as the same vermilion in a
darker room). **Ember** takes a mid-tone rather than the k-means accent, because
its accent was a highlight rather than a pigment.

The test uses two different measurements on purpose. ΔE (CIEDE2000) answers "is
this a different colour?" — the right question for panel versus page. Hue distance
answers "is this the same pigment under less light?" — the right question for the
two escape hatches, where ΔE cannot distinguish a shade from a stranger.

### Glass, because there is a painting under it

Every card, panel, command panel, sidebar and composer on a painted theme is a
frosted sheet: `backdrop-filter: blur(18px) saturate(118%)`, the panel tint at
55–76% over a `noiseDataUri()` grain so the surface has a tooth rather than
looking like a gradient. The tint is thick enough that the ink test passes over
the *busiest* part of every plate — that is why the alphas differ per theme (0.60
on book-stair, 0.76 on ember-rose) instead of being one shared number.

The generator auto-thickens a theme's glass if any ink falls below the floor, which
is how `rain` moved from 0.60 to 0.66: its cream accent made a thin panel fail.

### Motion, and why the page moves at all

The complaint that produced this round was that the animations were not visible
enough. The answer is not bigger decoration on the same elements; it is to give
every part of the page a job that involves moving, and to make the movement part
of the reading.

- **The view itself arrives.** `vn-view-in` wipes the screen with a clip-path,
  rises 16px and settles from 0.996 scale over 420ms, on every screen change.
- **Content arrives in an order.** `vn-panel-in` staggers the first six children of
  a panel from 40ms to 240ms, so a page assembles rather than appearing.
- **Glass answers the pointer.** A specular sweep crosses a painted card on hover
  and on `focus-within` over 900ms — one sweep, not a shimmer, and it runs for a
  keyboard user too.
- **The landing page is read, not scrolled past.** Cells, steps, numbers and the
  closing lines rise 10px as they enter the viewport, driven by
  `animation-timeline: view()` — no script, no scroll listener. The ink band under
  the claim finishes drawing itself as you reach it.
- **The paintings keep moving.** Twelve plates, each with its own 46–58s drift, so
  no background is ever static; the landscape keeps its mist, motes and ensō.

Everything above is in a `prefers-reduced-motion: reduce` block that sets the
final state, and the painted sheet's own reduced-motion rule stops the drift. No
animation carries words: the loading indicator is a drawn stroke, not moving
type, and no sentence is ever animated in and out of legibility.

### The default had to change (2.32.2)

Twelve paintings shipped, and the site still looked identical to a returning
visitor, because `DEFAULT_STYLE` was `minimal` — the one theme that is not
painted. Everything new lived behind a Settings tab nobody had a reason to open,
and a device with a saved `minimal` was restored to it by the first-frame mirror
on every single load.

Three things had to change together, and a test now holds them:

1. **The default is a painted room** (`rain`, the most evenly measured ground, so
   it is also the safest surface for any screen). `minimal` still exists by name
   and still sets no `data-style` attribute — it is the base sheet, not a theme.
2. **A migration, not a switch.** `styleEra` is stored in settings. Below era 2, a
   value of `minimal` cannot be told apart from "never chose", because the painted
   themes did not exist when it was written — so it is moved once, with a toast
   that names the way back. Any other choice is never touched, in any era.
3. **The mirror loses to the migration.** `applyStyle` is called at boot from the
   first-frame mirror; when that mirror holds the old default and settings have
   moved forward, the migration wins and the mirror is rewritten. Otherwise the
   app repaints itself into the past on every load.

### Security and the paperwork

The policy is no longer a sentence in a document. `serve.mjs` generates a
Content-Security-Policy at boot: a `sha256` hash per inline script (computed from
the HTML, so it cannot go stale), no `unsafe-inline`, no `eval`, and a
`connect-src` that names the app's real traffic instead of `https:`. The legal
set grew from four documents to ten, indexed at `legal.html`; the reasoning and
the out-of-scope list are in `docs/THREAT-MODEL.md`.

## Deliberate breaks, with the reason

These are reported by `impeccable detect` **and are not defects**. Each one is a
decision that has a cost, and the cost is accepted. Every entry is machine-readable
in [`.impeccable/config.json`](../.impeccable/config.json) with the same reason, so
a reviewer can see what was suppressed and why.

| Reported as | Where | Why it stays |
| --- | --- | --- |
| `overused-font` | every page | Space Grotesk is the brand face and the only display font bundled locally (`assets/fonts/space-grotesk-latin.woff2`). Swapping it to satisfy a popularity heuristic would change the identity to no one's benefit. |
| `numbered-section-labels`, mono `01 — 03` | hero, screens, writing | The numbered index above each title is the layout authority borrowed from [zero-vast.vercel.app](https://zero-vast.vercel.app): a document with sections you can count. It is information about position, not decoration. |
| `tight-leading` | `.wl-cell-title`, `.bl-card-title`, article `h2` | 1.10–1.16 is normal for display type at 19–30px. The rule's 1.3 floor is a body-text floor; applying it to the headlines would make the page look loose, not more readable. |
| `cramped-padding` wall sections | every `.wl-*` section, `bl-list-cards` | The hairline grid **is** the layout: cells sit flush against the shared 1px border on purpose, with the text inset inside the cell. It is also what the static reader gets wrong here: it cannot resolve `clamp()` padding, so 18–28px of real inset reads as zero. Verified by hand, then recorded. |
| `cramped-padding` frames | `gate-tabs`, `gate-optional`, `chat-shell`, `settings-tabs` | Left **visible** rather than suppressed. These are edge-to-edge frames: tabs share one underline, the two chat panes share one hairline, and the text is inset inside the pane. Padding the children would double every rule and break the frame. |

Nothing else is left. The `tiny-text`, `hero-eyebrow-chip`, `dark-glow`,
`radial-halo`, `repeating-stripes-gradient` and `codex-grid-background` rows this
file used to carry were **fixed** in 2.24.0 rather than argued: the copy that was
carrying sentences at 11px is 12.5–13px, the tracked-caps breadcrumb above each
piece is a breadcrumb, Pro Mode is monochrome, the hero grid and the stripe fields
are gone, and the em-dash staccato in the landing copy was rewritten as sentences.

## Where the look comes from (2.25.0)

The landing page stopped being a product page and became a **set book**. The
subject is a school textbook and a machine that quotes it, so the page borrows the
textbook's own grammar instead of a SaaS template's: a 76px margin column with a
folio number and a hairline rule running the height of the row, text set in one
column of a readable measure, hanging quotes, and the specimen answer presented as
a plate with its page number in the gutter. That single idea is the page's one
bold move; everything else on it is quiet so the idea can be seen.

This direction came from Anthropic's `frontend-design` brief (Apache-2.0, 9.4 kB
of Markdown, no code and nothing executed) — applied as a design brief, not as a
generator. What it indicted here was mostly the furniture a generated page
carries: eight all-caps eyebrow labels, thirty-five `↗` glyphs, three `·` meta
strings, a grey `<span>` inside a display headline to accent a phrase, fifteen
monospace uses, and a four-cell `₹0 / 33 / 11 / Tested` stat strip under the hero.
None of that was wrong exactly; it was the shape of a page that had been dressed
rather than written. All of it is gone, and `tests/landing.test.mjs` now fails if
an arrow, a middle-dot meta string, a caps label or a tinted phrase inside a
headline comes back.

The same pass reached the app. The two primary buttons in the ask hero lost their
trailing arrows; `STUDENT BUILT` and `YOUR STUDY SPACE` are sentence case in the
body face rather than a tracked caps tag; the arrow prefixes on three feature
lines (which were not links) are gone; and the blog's palette tokens were moved
onto the landing page's, which is what the palette-parity test in
`tests/blog.test.mjs` had been asserting and politely failing to get. A merge
accident that had given the header badge a two-column layout grid and 54px of
padding was split into its two intended rules.

## Motion, and where the four skills went (2.26.0)

Four external skills were read for this round — bang-motion, huashu-art-motion,
claude-drawing-skill and vox-director. All four are MIT, all four were read
through the public GitHub API, and **none of them was installed or executed**:
no `npx skills add`, no plugin, no hooks. `docs/SKILLS.md` records what each one
is and exactly what was taken from it, including the one that was read and
deliberately not run (vox-director needs a paid API key and ffmpeg to render
video, and neither belongs in a dependency list for a school project).

What changed, in the language the skills use:

- **The anti-slide-deck test.** Four hero elements all faded up with a delay.
  They now have four different movements: ink arriving, the outline word printed
  across the line by a `clip-path` wipe, the sub-line *set* (tracking closing),
  and the specimen plate turned on the Y axis out of a 1400px perspective. A
  test asserts that no two of them share an entrance, because a rule that lives
  only in a document is a rule the next edit breaks.
- **Background never static, movement from the material.** The margin rule of
  every section is now *drawn* downward as the section arrives, scroll-driven
  (`animation-timeline: view()`), and the plate in the claim section draws
  itself in the order a person draws with a pen: construction lines, outline,
  writing, the cited sentence, then the hatching on the shadow side of the
  folded corner. One inline SVG, `pathLength="1"` on every path so a single dash
  rule draws all of them, no image file, no JavaScript, no network.
- **A screen is laid down, not slid in.** In the app the `vn-view-in` fade and
  six-pixel rise is gone; the rule under the active screen's title is drawn
  across in 420ms and nothing else moves. The five goal cards are set down in
  order, and a meter travels to its value. Nothing loops; the global
  reduced-motion rule still cuts every animation to a hundredth of a
  millisecond, and the landing page's reduced-motion block restores the drawing
  to its finished state rather than hiding it.

Two rules came out of this round that now live in the law above: no element
enters the way another one does, and movement has to come from the material.

## Organised, not just tidier (2.26.0)

Six documents moved to `docs/` (design, deploy, local AI, packaging, checklist,
credits) and three stay in the root because the world looks for them there:
`README.md`, `LICENSE`, `SECURITY.md`. `docs/README.md` is the index,
`docs/STRUCTURE.md` is the map, and `tests/organisation.test.mjs` holds the
shape: no Markdown in the root except the two that belong there, every relative
link in the documentation resolves, no page the browser loads links into the
uncached `docs/` folder, and the counts in the map match the repository.

`.github/` now has CI that runs the same command a person runs (`npm run check`,
plus the secret scan first so a leak fails fastest), a pull-request template that
asks the four questions this project actually cares about, and two issue
templates — one for a broken thing, one for a wrong claim, because the second
kind is the one this project is about.

## The deploy was invisible, so now it says what it built (2.27.0)

Not a design change; the reason for one small server change. The live host was
pointed at a pull-request branch. That branch stopped moving when the pull
request merged, so every later release reached `main`, GitHub Pages and Vercel,
and never reached the site a judge would open. The build log was green and every
request answered 200.

`/api/health` now reports `build: { commit, branch, service, hosted }` from the
environment the host provides, and `npm run deployed` compares the live version
against this checkout and named the gap ("1 minor release(s) behind") with the
one dropdown to change. A deploy target is part of the product's honesty: the
judge page promises every number can be re-run, and a number re-run against a
three-release-old host is a lie nobody intended to tell.

## What a returning student sees (2.29.0)

The ask screen used to be the same for a first visit and a tenth: greeting, five
starting sentences, a box. That is right for a stranger and wrong for somebody
who was in the middle of chapter four last night.

So the screen now opens with what the student already has — the last three
questions they asked, newest first, with a plain-language time under each, one
tap to ask again — and a single quiet line under it: `6 day streak · 2 questions
today`. Both are counted from this device's own log, never from the network, so
they work in a room with no Wi-Fi. And both **hide themselves** when there is
nothing to say: an empty "recent" row and a `0 questions today` are the kind of
furniture that makes an app feel assembled rather than written.

On the landing page the same idea appears as a hairline: a 1px rule at the top
of the viewport that fills as you scroll, scroll-driven CSS with no script, and
switched off entirely for a reader who has asked for reduced motion.

## How this was audited

The pages are scanned with [impeccable](https://github.com/pbakaus/impeccable)
(Apache-2.0), the deterministic 62-rule detector — no model, no key, and no
network after the first download:

```sh
npx impeccable@4.8.0 detect index.html welcome.html judge.html privacy.html \
  terms.html blog styles*.css
```

**2.26.0 result: 4 failures and 3 advisories** — unchanged from 2.24.0, which was
itself down from 89 failures and 23 advisories. The rewrite added no new finding, and neither did the motion work: the detector
does not object to a page that draws itself, only to one that dresses itself. The four are the frames in the table above, left visible on purpose.
The three advisories are em-dash saturation in three of the ten pieces, where the
dashes are load-bearing dialogue rather than filler.

What the audit caught that was genuinely wrong this round: a Pro Mode overlay
built from a perspective grid, three coloured radial washes and glow shadows; four
coloured `border-left` accents on cards; a coloured brand shadow and an ellipse
halo; a pulsing 6px dot above the ask hero; stripe fields on the writing and
landing heroes and in the avatar patterns; a dozen rules carrying sentences at
11–11.5px; and fifteen em-dashes in one page of landing copy. All of it is fixed,
and `tests/design-rules.test.mjs` holds the rules so they cannot come back.

Earlier rounds used `impeccable 0.1.18` and took the same tree from 202 findings to
94 (marquee, pulsing dot, seven slogan eyebrows, a hundred declarations of 9–10.5px
text, seven body greys under 4:1). The tool is a development aid only: it is not a
dependency, nothing it produces is served, and the site still builds and runs
offline without it. Do not run `impeccable install` here — it writes agent hooks
that execute outside approval. `detect` alone is read-only and local.

### Tablet chat geometry (2.46.0)

The previous release's static CSS tests passed but did not prove that the chat was
usable. Headless Chromium at 1024×768 measured a 394px composer and only a 70px
message viewport during this investigation. The conversation inherited
`align-items: start` from its former grid layout; in the flex row this let the
chat column collapse instead of stretching. The composer also showed every
secondary control and its privacy explanation at once. Below 860px the height
reserved 60px for `.mobile-nav`, even though the simple shell hides that bar.

The conversation now stretches, messages retain their natural height inside a
scrollable log, and the viewport is anchored by its edges. The hidden nav reserves
zero space. Secondary controls remain reachable in an upward-opening, scrollable
Chat options panel. The painting/language/tracker counters and their CSS are
removed: decoration statistics do not belong in a student's conversation.

Answers have 90% warm-white paper, 16px body text, explicit rich-text colours,
and no displacement filter on the reading surface. Glass remains in the shell.
Keyboard offsets apply only with editable focus at unzoomed scale; a small
visual-viewport difference or pinch zoom must not move the dock.

`tools/check-chat-layout.mjs` checks actual Chromium rectangles at 1024×768,
800×1280, 768×1024, 390×844 and 1366×768. It exercises empty and long conversations,
asserts the bottom edge, a sub-200px composer, a message viewport exceeding 45%
of the screen, readable answer sizing, scrolling, and reachable web-search options.
Browser dependencies are optional and installed outside the repository; no CDN
or browser runtime is added to the app. Physical tablet software keyboards still
need device testing; desktop emulation does not prove their behaviour.

### Start, present, and return to learning (2.46.0)

The Start view is now the default, with a single question field, three starter
prompts and links to every study destination. It delegates to the original Chat
form rather than implementing a second answer path. The drawer always offers a
way back. Deep links to an existing view continue to work, and the first-run tour
starts and finishes on Start. A hidden-by-default `.section-toolbar !important`
rule initially hid the new heading; its scoped override is verified in Chromium.
Initialization also no longer announces a locked theme on every load.

`presentation.html` is a separate seven-section story for an audience: understand,
remember, prepare, discover, keep going and begin. Warm paper, dark ink and forest
green follow the 60/30/10 visual hierarchy. A classroom painting is reserved for
the cover. There are no code excerpts, infrastructure details, test counts or
comparisons with other projects. Full screen is optional; scrolling, arrows and
controls remain usable without it, and the content is readable without JavaScript.
Reduced motion and print are supported. The older Judge page remains verification
material and is labelled “Verification notes” in the app, not the presentation.

The language picker had a tile grid applied to the *group wrappers*, each of
which then had another grid. This produced squeezed columns and isolated rows.
The wrappers now use `display: contents`; all 33 buttons share three columns
(two only on very narrow screens), with natural wrapping for long native names.
Chromium at 390, 768, 1024 and 1366px reports eleven complete rows of three.

Nezaad activation uses a short paper welcome, rather than simulated identity
scanning. Skip/Escape, a bounded timeout, focus restoration and reduced motion
remain. A cloud route is selected only if the server advertises configured AI
or a direct keyed provider is configured; Offline mode is never overridden.
The previous route is retained as route names only, then restored on exit. A
reachable drawer action now leaves the mode even though the old top-bar chip
is hidden by the simple shell.

Untouched offline defaults connect to hosted AI when health reports it ready.
Explicit routing/local/offline choices are preserved. The deployment reported
OpenRouter and Bytez with two server keys during this work; only counts/provider
names were read. No values were copied into browser assets, settings or this repo.
Actual provider availability/quota is not guaranteed by health. Browser routing
checks used mocked cloud responses, not a real billed provider call.

Reproduce the browser checks with `tools/check-study-start.mjs` and the existing
`tools/check-chat-layout.mjs`; optional browser dependencies stay outside Git.

## 2.46.1 — less work, same appearance

Glass filter attachment uses one cancellable queue (one surface per animation
frame), cancels offscreen pending work, and releases removed surfaces. DOM
mutations scan added subtrees rather than every screen. View reveals batch
geometry reads before class writes; the presentation updates its navigation
only when the active slide changes. No blur, colours or animation timings were
removed. These are reductions in redundant work, not a measured FPS claim.

## 2.47.1 — make the existing artwork visible

The painted CSS generator emitted a later `background: <colour>` for each theme,
which reset the common `background-image`. Colours changed while all ten painted
backgrounds vanished. Generate `background-color` instead, with a regression test.
Theme previews also incorrectly appended `-640.webp` after the existing `.webp`
extension; they now point at the real thumbnail files. Glass gets a preview of
its existing anime classroom, not a plain swatch.

Settings → Look & language now includes **Background artwork**: the anime
classroom, ten paintings, or the unpainted Minimal look. Choosing a painting
applies its matched readable palette; the 17 theme tiles remain available for
colours, typography and surfaces. This deliberately avoids unmeasured arbitrary
palette/artwork combinations. Light/dark remains available only for the two
looks with real paired palettes, Minimal and Terminal, with the existing inline
explanation for fixed-palette themes.

Saved Minimal is no longer mistaken for an absent first-paint preference. Old
style migration now checks the actual stored era before overriding a mirror,
and a restored mirror choice is written back to the settings database. Early
paint also recognises the three light painted themes. No new external assets,
tracking, image generation or CDN were introduced; these are the existing local
offline-cached images, finally visible through their actual rendered CSS.

## 2.47.2 — remove accidental work and protect cached data

No new visual layer. This pass fixes lifecycle problems that wasted work or
interrupted use: the update watcher reloaded on tab hiding even without an update;
activation removed every origin cache instead of only old app releases; stopped
social polling left visibility listeners behind. Those are now guarded/cleaned up,
so tab switching does not restart the app, model caches survive app activation,
and login cycles do not accumulate wake-up callbacks. A stale `data-lite` flag is
also removed correctly when the device policy no longer requires it.

Private operator/setup routes are excluded from worker interception. Runtime
cache writes also respect `private`/`no-store` response directives. Cache API
failures degrade to a normal network response rather than breaking online pages.
This does not recover model files already deleted by a previous release, audit
previous operator-device caches, or establish that earlier private pages were
actually cached on a particular device. Deploying v89 removes older app caches.

Verification includes a real Chromium worker activation with an unrelated
synthetic model-cache marker, a simulated tab-hide with an unsent Start draft,
and inspection showing operator pages absent from the app cache. Unit/VM tests
cover no-store/private writes, blocked-cache operation, update guards, polling
cleanup and lite-mode removal. The appearance gate now waits for actual UI
readiness after reload instead of waiting for every background precache request
to become idle. This is not a measured FPS benchmark or a full security audit;
actual GPU inference, live provider quota and external database configuration
remain deployment/device checks.

## 2.47.3 — fresh visitors, not just returning profiles

A fresh 768px Chromium screenshot showed the fixed tour card covering the Start
heading and the Ask area. Previous appearance/navigation gates set the tour's
dismissal flag before loading, so they missed the first impression. Each guide
step is now inserted at the top of its actual view and occupies normal document
flow. It remains nonmodal; highlighting, keyboard controls and skipping remain.
The default Glass login introduction also gains a theme-backed readable sheet;
tablet column widths prevent its heading being squeezed beside the login form.

The new optional `check-first-visit.mjs` clears origin storage between four widths
and walks every step, checking target overlap and horizontal overflow, then
finishes and submits a question. Existing appearance/Start browser gates now wait
for the auth lock to clear, not just the initially active section in hidden HTML.
The Start routing mock also tolerates automatic guest entry when accounts are
unavailable. Verification screenshots remain local in ignored `.arena/`; the
precache generator excludes that scratch directory to avoid shipping them.

779 unit/behavior tests, secret/offline checks, fresh-visit, artwork and Start /
presentation / mocked routing browser gates pass. The live Render health endpoint
was observed on 2.47.2/main before this release; this is not a live inference test
or proof every possible screen/state is bug-free.

## 2.48.0 — learning studio and visible quiz variety

See `docs/LEARNING-STUDIO.md` for the demo sequence, sourced event references,
privacy disclosures and explicit feature boundaries. This release adds one real
screen, not disconnected mockup buttons: essay outlines/model drafts/feedback;
shared-device debate rosters, sides, rounds, model turns, cancellation, export and
coaching; independent Chekumuki/National Science Seminar/science-fair preparation.

The quiz problem was substantive: offline MCQs were cloze prompts with choices.
They now ask students to identify a complete evidence-matching statement, while
short answers request explanation and Mixed is the screen default. AI output is
also checked before use so malformed/all-fill mixed output does not silently
pass as variety. These heuristics do not promise professional exam question
quality. Explicit Fill remains available by choice.

No textbook PDFs were copied. The Library gives an official Telangana SCERT
entry link and import instructions. The official root returned HTTP 500 during
research; no invented deep links, permissions or syllabus completeness claims.
Competition references are historical/organiser resources, not current-year rules.
New studio UI labels are English; AI output requests the selected app language.

The browser gate verifies both successful and failed mocked AI turns, human
contributions preserved, coaching, literal safe text display, essay validation,
four-width layout and the actual offline Mixed quiz generated from starter pages.
787 tests, secret/offline checks and the existing Start/presentation/routing gate
pass. Live providers, actual model inference and production deployment require
separate verification. This release intentionally avoids further unrelated
features in the run-up to the presentation.

## 2.49.0 — private online debate, separate from pass-and-play

The studio gains an Online debate tab with real authenticated server persistence
and server-authoritative turn-taking, not a browser transcript pretending to be
multiplayer. Rooms require an unguessable invitation and signed-in membership;
hosts assign sides and control starts, skips, closure and invitation rotation.
Server AI uses the configured hosted key pool, never client-authored AI text.
Room revisions use compare-and-swap, and AI reservations prevent duplicate turns
or late responses overwriting a host skip. Local storage is single-process JSON;
Supabase uses its own new RLS-restricted table and conditional updates.

Polling is deliberately conservative (~4 seconds while visible), avoiding new
socket/CDN infrastructure before the presentation. Speech composition stays
outside the rebuilt room view, so refresh does not destroy typing. Session-local
room IDs restore server transcripts on reload; unsent drafts remain tab-only.
The new migration is delivered, not applied to a live database. See
`docs/ONLINE-DEBATE.md` for the deployment steps, limits, privacy and retention.

## 2.49.1 — avoid unnecessary background work

Every four-second online-room response previously rebuilt the transcript and
host controls, even with the same revision. That could interrupt selection/focus
and generate needless layout work. Accept now compares room ID, revision and
pending-AI state, updating freshness without replacing unchanged DOM. A stale
account's GET completion also no longer clears a newer account's read lock.

Chat/Play polls are gated by the active view plus visibility/network status;
social badge polling retains cross-screen updates but skips offline/hidden
starts and ticks. Hidden-page decorative CSS is paused using a visibility flag,
without changing the selected image or disabling functional spinners. The
seminar clock keeps wall-clock elapsed time but avoids offscreen DOM writes.
Intervals still exist; this release does not claim to eliminate all timer wakes.

Unit/VM tests cover unchanged/stale room acceptance, stale read cleanup,
visibility-listener lifecycle and hidden/offline/offscreen network gating.
Rendered tests verify stable invitation focus/transcript identity, no off-tab
room reads, correct stopwatch resume and actual computed animation pause/resume.
The real two-account local multiplayer and all17-theme gates pass, alongside
800 tests/offline/secret checks. Production performance, provider inference and
quantified FPS/battery gains are not established by these tests. No database
migration or new service is required for this release.

## 2.50.0 — solo-first Play (cache v94)

Play now opens with a guest-accessible local section, separate from account-only
multiplayer. Chess uses the existing legal engine with a bounded, casual computer
in a module worker (not Stockfish, a rated opponent, or cloud AI). It supports
White/Black, easy/normal, legal-square highlights, promotion choice, undo, hints,
keyboard movement and optional same-device two-player play. Background/view changes
cancel pending searches; returning resumes safely.

Quiz has 24 original questions, maths generates difficulty-based arithmetic, and
word scramble has 16 original clues. Daily sets are seeded by device-local date;
small pools repeat rather than suggesting unlimited content. Hints, explanations,
skip, mistake practice and downloadable answer review support learning. Browser
records distinguish game/subject/difficulty/length and do not grant online XP.
Sessions are tab-only; records are localStorage-only and can be cleared. Clearing
browser data removes them. Offline play requires loading/caching the site online
once. No database migration or provider key is required.

Validation: 813 Node tests, secret scan and offline check pass. Real Chromium guest
gate passes all four games, worker reply/undo/hint, deterministic daily replay,
maths scoring, word hint, review/local records, zero game API requests, widths
390/768/1366, and offline reload plus computer opening. Tablet screenshot inspected
at `.arena/solo-chess-tablet.png` (ignored). Existing study/start rendered gate also
passes four widths, all 12 destinations and language grids. No physical-device or
production Render claim is made; the AI routing regression uses its documented
mock provider. Cache/import versions and public release are advanced together.

## 2.50.1 — isolated intro and independent appearance (cache v95)

The intro now has its own opaque-backed room and suppresses the login gate's
visibility while open; the existing inert/focus trap/once-per-tab flow remains.
Intro ink/buttons follow the selected palette, fixing white-on-white light-style
text. Tablet section headers also leave space for the fixed menu logo.

Artwork is separate from palette: Follow theme, classroom, ten bundled paintings,
or no image. Switching palettes preserves an explicit picture. Glass is the default
across palettes; a separate solid-surfaces checkbox, reduced-transparency media
query and unsupported-blur fallback retain readable opaque panels. The existing
Glass palette keeps its own measured tint/sheet; other palettes use a 78% surface
tint. Canvas wrappers are explicitly transparent so they cannot hide the picture.
Preferences are device-local, normalized against known IDs, and mirrored using a
restricted local-asset URL pattern for the first intro/login frame. No new remote
image service, uploaded-image storage or account synchronization is introduced.

Optimization is structural, not an FPS claim: CSS frosting replaces unused SVG
refraction construction/observers; full-screen painted/background-position drift
and the glass wash animation are stopped. Lite devices use a smaller 4px blur.
Upstream lens source/notices remain; no provider or multiplayer behavior changed.

Validation: 814 Node tests, secrets and offline checks pass. Updated Chromium
appearance gate covers 17 palettes, ten distinct computed paintings, image decode,
independent-picture retention, transparent canvas wrappers, actual blur/solid toggle,
persistence, and intro/login isolation at 390/768/1366. Tablet intro/light-intro and
settings screenshots were inspected (ignored .arena artifacts). A separate real
browser reload decoded the chosen painting offline. Existing solo/offline-worker,
five-size chat layout, four-size Start/presentation/language gates pass. AI routing
regression uses its documented mock provider. Physical hardware, quantified power/
FPS improvements and production Render deployment remain unverified.

## 2.50.2 — keyboard-friendly solo practice and review polish (cache v96)

Solo question rendering now focuses its prompt, answer feedback or result heading
instead of abandoning focus when replacing DOM nodes. Feedback is followed by the
Next/results action in tab order. A labelled native progress indicator shows rounds
answered; disabled quiz choices visibly identify correct/incorrect answers, while
text feedback supplies the same information without relying on colour.

Chess squares announce colour and full piece names. Arrow navigation is bounded by
rank/file in both board orientations, and Escape deselects. Plain-text review export
is generated from structured responses, with score, hint count and separated numbered
questions/answers/explanations; it no longer concatenates list-item text. Helpers are
pure and unit-tested. No extra game polling, timer, network dependency or DB added.

Settings adds an explicit background/glass reset: restore Follow theme + glass,
retain the palette and all study/account data. Existing independent preferences,
solid-surfaces and local persistence remain in place.

Validation: 817 tests plus secrets/offline checks pass. Updated real Chromium solo
gate exercises keyboard boundaries/deselection, descriptive labels, feedback/prompt
focus, keyboard Next/results, native progress, actual export Blob text, four games,
worker and offline reload. Appearance gate checks the new reset retains palette,
restores Follow theme/glass, and retains previous 17-theme/three-width regressions.
No physical-screen-reader or quantified-performance claim is made.

Tablet screenshot inspection also exposed duplicate tool headings: the shared
sticky page banner repeated each tool's own title and sat under the fixed menu
logo. For tool screens it is now visually clipped (its h1/live-region stays in the
accessibility tree), leaving the existing visible section heading and its actions.
The tablet feedback screenshot was re-captured and inspected after this fix.

## 2.51.0 — usable web fetch and textbook-portal discovery (cache v97)

The bounded same-origin fetcher now advertises and decodes gzip/deflate/Brotli.
Both compressed transfer and decoded bytes are capped at the existing 12 MB limit;
invalid/stacked encodings fail, abort/timeout tears down decompression, and all
redirect/DNS/socket pinning, private-network, credential, rate/concurrency and TLS
protections remain. This is a compatibility fix, not a site-block bypass.

Library's Web fetch panel supports explicit Find book links. Fetch the public
portal once, inspect anchors in an inert unattached template, prioritize PDFs and
textbook links, and show at most 60 candidates from the first 2,000 anchors. Relative
links resolve against the final response URL. No scripts, frames, images or page
markup are attached/executed; rendered labels use textContent. Private literal/
credential links, non-web schemes and executable/media/archive candidates are
filtered; every chosen URL still passes the server's authoritative SSRF checks.
Explore a category or import a chosen PDF; no automatic crawler or guessed book.

Persistent status reports errors and success; buttons lock concurrent actions and
idle-update reload waits while fetch/indexing is active. Missing server routes or a
static-host HTML fallback are rejected rather than importing this app as a book.
Offline fetch explains that internet is needed; already imported books remain local.
Direct webpage/text/PDF import and chat link reading retain their existing paths.

Validation: 822 tests, secrets and offline simulator pass. New compression tests
cover all three codecs and expansion limits. Discovery tests cover relative/deduped
links, unsafe links, title normalization and result bounds. Chromium fixture gate
`tools/check-web-fetch.mjs` covers portal → category → PDF with actual vendored
PDF.js extraction/index/storage, inert resource behavior, three widths, 403,
static-fallback rejection and offline preservation. Upstream responses in that gate
are explicit fixtures, not a live SCERT claim. A live outbound GitHub smoke request
from this sandbox failed to connect. The live SCERT site and production Render
release have not been verified. Public static HTML and ordinary document links are
supported; JS-only portals, login/CAPTCHA, scanned PDFs without text, server blocks,
TLS failures and oversized files may require manual browser download + upload.

Deployment: web fetch requires the Node server (`node serve.mjs`, e.g. Render).
A static-only host cannot perform same-origin `/api/fetch`; this release detects
that condition and gives an actionable upload/server-backed-site message.

## 2.51.1 — calmer quiz selection and guided human-only debate (cache v98)

Quiz MCQ rows now keep fixed geometry, native radio controls and a restrained
120ms colour/border transition rather than inherited transform/reveal motion.
Reduced-motion disables even that transition. Quiz/view entrance transforms are
removed; the runner explicitly stays opaque so removing the reveal animation
cannot strand it at opacity zero. Native arrow/radio behavior and focus outlines
remain. Questions label their answer controls, Previous/Next focuses the new prompt,
and Clear this answer plus an answered-count status support revision before grading.
Status text updates only when the answer count changes, not every typed character.

Local Debate room accepts zero AI speakers. Choosing that with one human switches
to two, assigned opposite sides. Both sides are still required before starting.
Each turn shows an opening/rebuttal/closing evidence-focused guide, a word count and
speeches-completed progress. Advancing focuses the turn heading and clears the old
draft. Ending warns about unsaved speech text as well as the transcript. Optional
AI turns/coaching, role-play disclosure, cancellation and online debate are unchanged.

Validation: 824 tests, secrets/offline checks pass. Expanded Chromium learning-studio
gate covers existing mocked AI failures/coaching, a complete human-only debate with
zero additional AI calls, word counts/progress, actual mixed quiz generation, stable
MCQ rectangles/transforms, answer count/clear and visible runner. Tablet screenshot
inspected after the opacity fix. Four viewport layouts remain in the rendered gate.
AI is mocked; no production/live inference, physical-device or screen-reader claim.

## 2.52.0 — task-aware AI, bounded context and recoverable writing (cache v99)

Fixed a concrete WebLLM instruction conflict: its universal wrapper included the
textbook-only SYSTEM_PROMPT even for essay/debate calls. The wrapper is now a
neutral, age-appropriate task-aware safety policy. Textbook and outside-source
calls still supply their own citation/grounding system rules; creative tasks no
longer inherit a blanket textbook refusal. Added opt-in Qwen2.5 1.5B and 3B entries
verified against the shipped WebLLM catalogue. The runtime/default recommendation
is not silently changed and no model download is started automatically. Sizes are
estimates, hardware/quality vary, and real GPU inference has not been validated.

Hosted answer prompts can include 16 recent messages (12 for outside sources),
14k characters of labelled evidence and 6k of conversation brief. The brief covers
up to eight exchanges and discards older lines first rather than slicing off the
newest exchange. WebLLM retains compact prompt budgets and latest memory tails;
compact studio drafts/transcripts explicitly indicate partial excerpts. Debate
prompts also retain short opening positions when recent turns no longer contain
them. Server per-message cap is 40k characters, still at most 20 messages and under
the existing total HTTP request-size limit. This is bounded context, NOT complete
or indefinite model memory; provider-specific windows still apply.

Essay draft/output and local debate transcript/current draft recover in the SAME
TAB through sessionStorage. Debates resume explicitly and validate bounded roster,
turn/transcript and team consistency before recovery. No provider keys or account
sync are stored; clear controls and shared-device warnings are provided. Recovery
may be unavailable if storage is blocked or a debate exceeds 300k transcript chars;
exports remain necessary for durable copies. Added topic/motion starters and a
print-ready essay window built only with textContent; browser Print/Save as PDF is
user-controlled, not a server-generated PDF. AI coaching output is not presented
as verified research.

Reader now offers original-PDF download when cached, labelled extracted-text
export, direct page-position entry and correct keyboard behavior while editing
notes. Document look is still extracted reading text; images/layout remain in the
original PDF, not falsely reconstructed. Web fetch discovers PDF object/embed/frame
URLs from inert static viewer markup without loading or executing that markup.
No JS execution, CAPTCHA bypass, credentials, private-network access or automatic
crawl was added. Existing Node deployment/size limits and manual-upload fallback
remain; live SCERT/production fetch has not been verified.

Validation: 829 tests, secret scan and offline checks pass. Pure regressions cover
context retention/budgets, task-rule separation, model catalogue compatibility and
recovery corruption checks. Expanded Chromium gates cover essay and active debate
reload recovery, print-ready text (OS print mocked), actual PDF.js/index/storage,
embedded-PDF discovery, cached original download link, text-export Blob, reader page
jump/notes keyboard and three widths. Studio AI responses are fixtures; no live
model-quality, real WebGPU speed, physical-device or production deployment claim.

## 2.53.0 — install entry points, Android preview and overload protection (v100)

Start has Add to Home Screen (existing install sheet/browser prompt, with explicit
iOS instructions) and a direct built Android preview asset. Explicit chat commands
open essay/debate/web-fetch/install controls without silently generating content,
installing software or sending provider requests. Portal discovery gains a local
filter by class/subject/language over the bounded existing results.

Reference inspected through gh: Techno-projects-cpu/AgentContext-Storage,
.github/workflows/android-apk.yml and works/apps/namaz-azan/README.md. Reused the
GitHub-hosted Android SDK/JDK17 build approach, not app code or signing material.
No edits made in that repository. This sandbox has no Android SDK/JDK, so CI built
and linted the native preview. Successful Android runs: 46558945226 and 46559208172.
The latter published android-preview-v2.53.0/vignan-study-preview.apk (11,346 bytes,
GitHub asset SHA256 1c03b1a56ecb8a9247313b47ecf200adf1325c6b5e1526ea4cb89040516b03af).
Direct artifact download in this sandbox was blocked by its outbound-host policy;
release metadata and build success were verified, not physical installation.

The preview is a small platform Java WebView wrapper, not a repackaged neural model.
Online it opens the canonical HTTPS Render site. External sites go to the browser;
no JS/native bridge, cleartext, private signing key, provider key or TLS bypass is
included. PDF/text picker uses Android's document picker. An isolated first-launch
offline keyword note finder is bundled. It is NOT an LLM and does not persist notes.
Browser LLM weights still require optional downloads and compatible WebGPU. Bundled
neural inference remains UNIMPLEMENTED, not a renamed extractive engine. Preview
signing can change between versions, so reinstall may delete data; browser and
WebView storage do not automatically transfer. WebView print/download/mic/popups
remain unvalidated; use the browser for those. See android/README.md and legal pages.
Release assets are no longer overwritten by routine pushes; manual main workflow
publication refuses to replace an existing preview version.

Server AI work uses an eight-lease gate with idempotent release on response finish/
close; excess work returns 503 + Retry-After instead of accumulating an unbounded
queue. Official first attempts rotate over existing configured keys, with student
keys still last and existing cooldown/fallback preserved. This is load shedding and
key distribution, NOT multi-user proof for every endpoint or a crash-free promise.
No account/database migration or real API-key inference was attempted. Android build
sources/signing outputs are excluded from browser serving and precache.

Validation: 832 tests/secrets/offline checks pass; capacity/key rotation and command
regressions added. Real Chromium Start/install-sheet and four-width navigation/
language/presentation gate passes; mocked provider routing remains labelled. PDF
fetch/embedded discovery/reader/storage/offline fixture gate passes. Production
Render, physical Android/WebGPU, OS install dialogs, sustained multi-user load and
bundled LLM inference remain unverified or unfinished as stated above.

## In progress — extensionless URLs and complete language switching

Public .html requests now receive a 308 to an extensionless route, preserving query
parameters. The clean route resolves the existing file; source/private paths remain
blocked. Vercel cleanUrls mirrors the public-route intent; service-worker offline
navigation can resolve clean paths to cached HTML. Existing links remain compatible.
The changes have not yet been promoted as a new cache-versioned release.

Selected language is enforced in a shared system message at callRoutedModel, so
studio and other task callers no longer depend on textbook-specific user prompts.
It preserves JSON keys/code/URLs/citations and instructs translation of prose/JSON
string values. This is prompt enforcement, not proof of model compliance. Test uses
a mocked provider; actual multilingual inference remains to validate.

Previously unmarked static index labels now use existing reviewed dictionary keys;
Start title/actions gained Telugu/Hindi/English entries. No automatic DOM translation
of user books/chat/code is performed. The install action label is now Install app.
NO Sanskrit rename was applied. Sanskrit names were suggestions only.

**Still unfinished: complete UI localisation in all 33 catalogue languages.** Most
languages only have core strings; English fallback remains in long-tail and dynamic
screens. Existing offline keyword/source extraction does not translate English
sources. Do not call this complete or merge as a full-language fix. Next: inventory
all hard-coded/dynamic strings across app/auth/studio/legal/presentation, supply and
review per-language dictionaries, test rendered screens and real generated answers,
then bump module/SW cache and run full regression before merge.

Validation at this checkpoint: 834 tests + secrets/offline checks PASS; Chromium
Start/navigation/install/four-width tests PASS, including te/hi/en Start-title and
document-language switching. Rendered privacy.html?test=1 redirects to /privacy?test=1.
Integration tests cover old→clean redirects, actual clean content, query retention,
private Android source denial, and selected-language system policy without caller
message mutation. Vercel deployed routing and real AI providers not exercised here.


### Same-branch follow-up — explicit book/web search and import

Library Web fetch now has a separate query form (public-domain books / web sources).
Search returns inert labelled results, not imported snippets. Choose Import and
confirm the rights/download prompt to fetch the actual readable PDF/text/HTML through
the existing SSRF-guarded size-bounded fetcher and persist it in the local library.
Search itself does not mutate books. `find the book TITLE` opens and runs this book
search via an explicit chat intent; it never automatically downloads a guessed match.

Book mode uses fixed-host https://gutendex.com/books/?search=...&copyright=false.
Only entries explicitly marked copyright:false with readable HTTPS gutenberg.org
formats are offered; archives/unknown/protected entries are excluded. Catalogue
copyright is not a local legal determination. Coverage is classic public-domain
books, NOT all SCERT/NCERT/modern textbooks. Official portals/direct URLs remain the
route for those books. Public fetching still cannot bypass authentication, CAPTCHAs,
paywalls, robots/access restrictions or JavaScript-only views; private address/port/
redirect restrictions remain. No claim that every website can be fetched.

Optional STUDY_AI_BRAVE_SEARCH_API_KEY enables full Brave Web Search results via a
fixed server endpoint, with its credential sent only in an upstream header. Existing
STUDY_AI_SEARCH_URL/TOKEN also supports a configured JSON web-search provider. With
neither configured, web mode remains Wikipedia/DDG instant-answer summaries, not a
full search index. UI states this explicitly. No key added/configured in this pass.
Search uses existing rate limits, active-search gate, bounded response reader, abort
deadline and cache; book vs web and snippets vs passages use separate cache keys.
Book searches don't prefetch unchosen full texts. Privacy notice lists the providers.

Browser testing found that extensionless redirects broke real Chromium precaching of
index.html. Canonical redirects now apply to document navigation/legacy clients, not
Fetch Metadata dest=empty background requests; cache keys stay stable. Retested real
worker activation, PDF search/import/persistence and offline preservation successfully.

Validation: 838 unit/integration tests + secrets/offline PASS. Extended Chromium
web-fetch gate PASS: fixture search -> explicit confirmation -> actual PDF.js index
and persistent book, plus portal/embedded PDF/reader/three widths/403/static-host/
offline library checks. Provider searches and source downloads are fixtures in that
gate; live Gutendex/Brave/Gutenberg cannot be reached under sandbox outbound policy.
No claim of real provider or physical phone validation. APK asset metadata rechecked
via GitHub: vignan-study-preview.apk, 11,346 bytes; existing build remains unchanged.
Name unchanged. Full 33-language UI request above remains incomplete; PR stays draft.

### 2.54.0 / cache v101 — user-approved partial-scope merge

User explicitly requested merging PR48 despite its documented remaining language and
bundled-model limitations. Re-ran 838 tests, secret scan and offline simulator PASS;
Chromium Start/install/navigation/presentation at four widths, te/hi/en Start label
switching, mocked hosted/local routing, and book-search/PDF/import/reader/offline
fixture gates all PASS with no browser page errors. Module URLs and SW cache bumped
to v101 so installed clients receive the changes rather than keeping v100 assets.
This does not certify all errors absent, live providers, physical Android installation,
full-language coverage or bundled neural inference. Those limitations remain.

## 2.55.0 / cache v102 — Gemini discovery and import reliability

Gemini browser and server defaults use `auto`, querying the official Google v1beta
models endpoint with header authentication rather than guessing a model ID. Discovery
is capped at three pages, retains only advertised generateContent-capable text model
IDs, excludes specialised audio/image/live/etc models, and chooses at most three
candidates. Preference is stable before preview/experimental, newer numeric release
before older, Pro > Flash > Flash-Lite within a release. This is an explicit heuristic,
NOT a benchmark or a promise of availability, free tier or pricing. Auto can choose
a billable model: pin an exact model ID to control model/cost. Custom endpoints require
an explicit model. Existing browser default gemini-3.5-flash-lite is migrated to auto;
other explicit IDs are preserved. Explicit server GEMINI_MODEL values are preserved.

Model list caching is memory-only, five minutes, at most 32 key fingerprints; no key
is written to the cache, URL, response or disk by discovery. Requests retain outer
abort/time budgets. Model-specific 404/429/503 failures try the next discovered model
before key exhaustion; manual IDs never silently change. Actual resolved model is
reported rather than auto. Existing per-key rotation/student fallback and routing
remain. Only Gemini gained catalogue discovery; other providers retain their existing
configured model selection. Gemini listing does not guarantee generation permission
or quota; all candidates can still fail. Discovery failures show a manual-ID/permissions
message, not an invented fallback model. Runtime/API-host access remains untested live.

Local upload entry now blocks rapid duplicate submissions and concurrent remote import/
discovery; paste entry blocks while another import runs. Remote import/discovery also
checks local/paste work. Existing readable-file/binary/size/SSRF protection remains.
Pasted public domains gain HTTPS; credential/non-HTTP URLs remain rejected. Saved source
URLs (ignoring fragments) are detected before download, with another check after final
redirect resolution to prevent duplicate indexes. Selecting a failed file still leaves
an actionable error and supported inputs remain PDF/readable text/inert HTML, not office
archives or scanned-PDF OCR. No unrestricted website-bypass claim.

Validation: 844 tests, secret scanner, offline simulator and git diff --check PASS.
New fixtures cover Gemini ranking, discovery/cache/manual/custom/no-model behaviour,
server+browser Pro-quota-to-Flash fallback and resolved model reporting. Chromium
web-fetch gate PASS with real local text upload/repeated-click guard, scheme-less
URL/duplicate-fetch check, actual PDF.js indexing/storage, book search confirmation,
portal/embedded discovery, reader/export, 403/static-host feedback and offline preservation.
Upstream/source/search/model fixtures are not live provider tests. Start/install/
presentation/navigation/four-width/language-core/mock-hosted routing gates PASS, no
browser page errors. New module is versioned and precached; cache/module version v102.
Known full-language and bundled-neural-model gaps from prior release remain unchanged.

## 2.55.1 / cache v103 — unambiguous background-only selection

User reported background changes still applied whole themes, plus Start numbering
13 preceding 12. Existing image-like style tiles intentionally invoked applyStyle,
while the independent image selector was a dropdown above them. Added an explicit
Background image only thumbnail gallery with independently labelled/pressed buttons.
Those handlers change only artwork, not style/palette/font/surface. Theme controls now
have their own heading and explanation. The existing Follow theme option is retained
as an explicit opt-in to matching wallpaper, and dropdown/gallery selection stays in
sync. An explicit non-classroom artwork also hides the classroom picture regardless
of theme-specific wall rules. Original independent surface preference is preserved.
Start Speak & write is 12 and Presentation is 13, so visual order is 01–13.

Validation: full suite/secrets/offline checks and rendered appearance gate. Chromium
asserts image-only choices rain/stair/glass/none retain theme ID, computed body ink,
font and surface; confirms selected button and sequential Start numbers. Existing
17-theme/10-distinct-painting, image decode, three-width artwork/overflow, glass/solid,
Minimal reload and opaque-intro/login isolation checks PASS, no page errors or missing
artwork. Screenshot .arena/background-picker.png visually reviewed: Rain window behind
unchanged Glass Morphism palette, separate image and theme controls. Versioned cache
v103 ensures old installed code is not retained. No hosting configuration changed.

## 2.56.0 / cache v104 — unified search/address input and bounded downloads

User reported needing https:// despite Library-only normalisation. Root cause: the
attachment form still used type=url, so native browser validation could prevent its
submit handler running. Attachment and main Library read/search fields now accept
plain topics/book names or bare public domains. A shared classifier routes addresses
through normalisation and guarded fetch, and topics through explicit web search.
Attachment queries open Library search; addresses still use the existing import/read
path. No guessed search result is downloaded automatically. Explicit book catalogue
mode remains available in the dedicated search form. Search operators such as site:
and natural colon punctuation remain queries. Non-web executable schemes and credential
URLs are rejected, not sent to search. Invalid/relative/credential-bearing result URLs
are ignored before constructing links. The search-provider limitations from 2.54 remain;
this improves inputs, not full-index coverage or site access bypass.

Remote download now accumulates bounded stream chunks and cancels on the 12MB limit
even without Content-Length, instead of allocating an arbitrary whole response before
checking. Compatibility fallback for non-streaming response mocks remains bounded
after read. Web import and discovery explicitly check the app Offline mode before
network activity; local books/uploads stay available. Existing request deadlines,
server-side SSRF/DNS/redirect/file-type protections and consent controls are unchanged.

Validation: first-party tracked JS/MJS syntax sweep (node --check, vendor excluded),
847 tests, secrets, offline simulator and diff check PASS. This is automated coverage
and targeted source review, NOT a claim that every line was manually audited or no
bugs remain. Android native source/vendor code was not rebuilt in this website pass.
Chromium web-fetch gate PASS: actual attachment form without protocol, topic search,
main input query routing, PDF.js/import/index/persistence, repeated local upload clicks,
duplicate normalised source, app Offline mode blocking import/discovery with no network
fetch, actual offline preservation, reader and three-width checks. Search/source fixtures
used; real external sites/providers not reachable under sandbox network policy.

Additional rendered gates PASS: browser resilience (cache preservation, drafts, hidden
stopwatch work avoided, offline mixed quiz); recovery (503 to loaded local model and
cooldown, mock inference); real offline solo games/chess worker; essay/debate draft,
print text and layout workflows (mock AI/print dialog); chat composer/long-answer geometry
at five tablet/phone/desktop sizes and judge steps at four widths. No page errors reported
by these gates. Live provider quality, multiplayer, physical Android, full-language
translation and full-deployment load testing remain unverified or unfinished as before.
No hosting migration or credential configuration change in this release.

## 2.56.1 / v105 — direct clean Presentation links

User still saw .html because Start/menu/login-footer anchors continued to target the
physical filename, depending on online redirects that are not performed for cached
legacy navigation. All three application entry links now directly target ./presentation.
The HTML filename remains the offline cache/storage key; the existing worker maps clean
navigation to it. Old online presentation.html links still redirect with query retention.
Versioned module/cache bump v105 refreshes installed app HTML. Tests cover rendered HTML
anchor targets, clean route slide content, legacy redirect/query preservation, and VM
worker offline navigation resolving cached slides rather than app-home fallback. This
pass does not rename files or migrate hosting.

### Server routing upgrade — Groq + OpenRouter

User added OpenRouter alongside Groq. Normal /api/ai official pool now uses provider-
fair rotation: group by provider, alternate first provider across requests, rotate
within each key group, then interleave groups. Student keys stay after the official
pool. No fan-out/duplicate paid generation, automatic pricing inference or model-ID
change; free OpenRouter requires its configured openrouter/free route. Debate keeps
its existing configured order (not normal /api/ai provider rotation).

Multi-route upstream attempts capped at 10s within existing shared 25s budget, preserving
fallback opportunity after a stalled fetch. Single routes retain full remaining budget.
Timeouts and HTTP 5xx get cooldowns; eligible HTTP failures respect numeric Retry-After
with five-minute clamp. 5xx does not itself trigger exhausted-credit classification.
Existing all-keys-cooling recovery-probe behaviour is unchanged; not strict global
quota enforcement. Server-only changes need deployment, not browser-cache bump.

Validation: 854 tests + secrets/offline checks PASS; added unequal-key provider fairness,
key interleaving, Groq stall -> OpenRouter resolved model fallback, and 503 Retry-After
without exhausted-credit tests. Provider calls are fixtures; no live keys accessed or
configured. No claim of quality/throughput benchmark or production load validation.

## 2.56.2 / cache v106 — site-wide clean navigation

User correctly reported Welcome still exposed .html after Presentation-only fixes.
Audited all 25 root/blog public HTML pages and converted their internal navigation,
canonical/share URLs and structured-data page URLs to extensionless addresses. Root
index links resolve to ./ and blog index to /blog/ (trailing slash preserves relative
article assets). Updated sitemap, RSS links/IDs and security contact policy URL. Files
and offline cache keys intentionally remain .html; external organiser/document URLs
are untouched. Existing server legacy redirects remain compatible. Added offline
worker resolution for clean directory indexes, so /blog/ loads cached blog/index.html
rather than app home. Versioned assets/SW cache v106 refresh installed HTML.

Validation: 856 tests + secrets/offline PASS; integration test enumerates every root/
blog HTML file, requests its real clean HTTP route, validates HTML 200, and rejects
remaining same-site .html hrefs (including canonical URLs). Link/canonical/sitemap/feed
and legal-page tests updated to resolve clean routes to physical files rather than
mistaking clean links for missing files. VM worker regression checks clean /blog/
offline index lookup; existing Presentation clean offline regression retained. No
live-host deployment validation or claim of physical HTML file removal. No hosting
migration, provider/model or key changes.

## 2.58.0 / cache v112 — bounded batch uploads and finishing pass

Local file selection/drop now accepts up to 10 books with a strict aggregate
50,000,000-byte (decimal 50 MB) budget per batch, including the single-file case.
No silent slicing to the first ten files: reject the entire invalid selection
before reading, and revalidate immediately before processing. Readable text/HTML
and PDF file caps match the batch byte cap; pasted notes retain their existing
4 MiB guard. Remote website downloads retain the separate 12 MiB SSRF-safe streamed
limit. This is local browser import, not a 50 MB POST through Vercel/Render.
Executable/archive/signature checks remain in place.

Process one book at a time. Report book/file/page status and individual failures;
keep only failed files selected for retry, and remove successful files BEFORE UI
refresh, avoiding duplicate insertion after a refresh failure. Shared subject,
grade and board apply across the batch; filenames name individual books. Invalid
replacement clears stale selection. Cancelling a picker retains it. Fix nested
file-input click bubbling through dropzone; lock picker during import. Title is
disabled only for multiple files, then restored. Existing PDF protections remain:
800-page extraction cap, 4 MiB extracted-text guard, raw PDF retained only through
20 MiB. A larger uploaded PDF is not a promise that every scanned/oversized-text
page can be indexed, nor a guarantee of unlimited browser storage. No OCR added.
Large readable-text indexes remain device/memory dependent.

Cosmetics: preserve theme/glass/artwork, add a quieter dashed drop target, strong
keyboard focus, readable size/count/privacy hint, wrapping scrollable file queue,
and live status messages. Mobile 390px overflow check passes.

Validation: 868 tests, secrets/offline and JavaScript syntax checks. Unit tests cover
exact 50 MB and 10-book boundaries, one-byte/one-book over, aggregate overflow,
invalid/empty sizes, blocked files, pre-read rejection and sequential partial failure.
`tools/check-upload-batch.mjs` passes in Chromium at tablet/phone sizes with ten
real local text indexes; confirms registration default, bare Start URL, count/size
rejection and restored controls. `check-chat-api-first.mjs` passes with a clearly
mocked hosted response (one API request, no search). Fixed that test's early guest
entry race by waiting for auth unlock. Browser runtime libraries extracted from the
Chromium npm bundle into /tmp only; no dependencies/binaries added to Git. No live
provider quota, production account, physical phone or full 50 MB PDF parse claim.

## 2.59.0 / cache v113 — native Android correction and real web indexes

User clarified “app” meant APK, not just the web build. Native version is now
2.59.0-preview (25900), same original name, launcher/adaptive icon, Android 12+
splash and branded porcelain toolbar with progress/retry/offline states. Keep fixed
Render HTTPS origin, no native JS bridge, no TLS bypass/cleartext, separate isolated
bundled offline notes (not an LLM). Restore online navigation on activity recreation.
Native document picker now honours multi-select, returns ClipData URIs, rejects over
10 books or known aggregate 50,000,000 bytes, and lets web validation handle every
actual File size including unknown provider sizes. Never silently trim a selection.
API 26 navigation-bar lint issue fixed with version-qualified API 27+ light icons.

Tavily and Serper Google-backed search adapters join existing Brave; separate server
keys required, no keys configured/copied. Fixed endpoints, private header auth,
response byte guards and safe URL parser preserved. Parallel providers share timeout,
interleave results rather than allowing first index to monopolise six slots, retain
labels/deduplicate, survive individual failure. Limited Wikipedia/DDG Instant Answer
fallback accurately labelled; health/startup lists configured indexes. Explicit web/
freshness requests use actual search evidence before AI summary, not invented live
facts; ordinary greeting still makes no search call. Fixed stale server release
health/admin/setup strings to derive from package.json instead of literal 2.53.0.

873 local tests + secrets/offline pass. Native CI assembleDebug and lintDebug pass
after API26 correction (run 46817864257); build workflow additionally verifies APK
signature and emits SHA256 on subsequent runs. New release is still debug-signed:
persistent private production signing and physical-device verification are not
invented. Artifact download from Actions is blocked in sandbox by Azure host egress;
explicit workflow_dispatch publish_preview creates immutable GitHub preview assets
from the selected revision. Old tags/assets are never overwritten. No bundled neural
model, universal engine scraping, live search key/quota or physical Android claim.

## 2.59.1 / cache v114 — all-screen clean routing

Prior Start-only fix left other screens generating ?view=ask/quiz/etc. Replace the
entire view-query convention with APP_ROUTES in js/shell.js: root Start, /ai assistant,
/library, /quiz, /exam, /flashcards, /code, /progress, /friends, /hall (student chat),
/play, /studio, /settings. Every view is covered by a route parity test. Navigation
removes only the obsolete view parameter and preserves unrelated parameters/hash.
Startup resolves the path, legacy view bookmarks and shared ask drafts; normalises
URL rather than overwriting a deep link with Start. Referral links, PWA shortcuts
and Welcome studio link use paths. No extension/filename or view-query is generated.

Render serves index.html only for the explicit known app route set, redirects old
view bookmarks and app trailing slashes, retains static public pages and normal 404s.
Vercel explicitly rewrites the same app screens to index.html while preserving the
existing /api proxy. Legacy query links still resolve client-side on static hosting.
Assets resolve from the root-level paths; offline worker fallback still serves cached
index.html. Fixed inherited-property lookups in server alias maps (unknown names such
as constructor must not become a function-valued file path). APK binary unchanged:
its hosted WebView receives the new route code after Render redeployment/cache update.

Validation: 875 tests + secrets/offline PASS. Real HTTP integration requests every
route, checks old-query/trailing-slash redirects and Vercel mapping coverage. Chromium
tablet rendered test tools/check-clean-routes.mjs opens all 13 screens directly,
verifies legacy ?view=ask -> /ai, real Library button navigation and /ai offline reload;
no page errors. Query/hash/referral unit coverage retained. This is not a claim of
live-host rollout or a new native APK build.

## 2.60.0 / cache v115 — cancellable chat and real DOCX import

User reported indefinite rotation for “what is a Laptop”, failing uploads and DOCX
rejection. Live provider state was not accessible, so no claim of reproducing their
exact provider outage. Found explicit WebLLM load/generation bypassed the existing
route deadline; now it is bounded too. Added a 45s end-to-end Ask watchdog (including
health/setup work), per-request abort signal, visible Stop control, timeout/cancel
responses and finally-unlocked send/spinner. Signals reach primary API/local calls;
late results hit an abort check before committing chat content. App action return is
checked too. No API keys/models changed. This is not a promise every answer arrives.

File reads have 15s race deadlines and PDF extraction a 60s deadline. PDF cancellation
destroys its loading task/worker and removes listeners; late progress is ignored.
Batch failures remain visible/retryable; 50,000,000 bytes / ten books unchanged.
DOCX is no longer categorically rejected: local inspectFile lazily loads inert Word
text extraction with vendored MIT fflate 0.8.2. Require actual DOCX package parts,
reject macros/embedded objects, traversal, DTD/entities, >1024 entries, >8MiB relevant
XML and suspicious expansion ratios. Only allowed XML text nodes are read; no links,
images, relationships, HTML or external resources are fetched/executed. Old .doc,
.docm, arbitrary ZIPs and image-only documents are not newly supported. Word page
layout is not retained; imported text uses the text index's page segmentation.
Precache includes extractor/vendor module for offline use.

Android 2.60.0-preview (26000) adds DOCX picker MIME and allows content-provider access
for explicitly selected system documents. No broad storage permission, file:// access,
native bridge or TLS bypass added; Android URI grants remain required. New APK needed
for these native changes. Build/lint/signature checks pass; physical-phone file-provider
behaviour is still not asserted. Persistent production signing is still outstanding.

877 tests + secrets/offline PASS. Chromium tablet failure fixtures verify stalled
laptop request ends, controls unlock, Stop works, subsequent API fixture answers and
an actual DOCX indexes into the library. The 45s browser timer was accelerated only in
the test (not production) to exercise timeout deterministically. Unit tests cover late
result suppression, real DOCX extraction, malformed/short ZIPs, entities, macros and
expansion-limit rejection. Native build is CI-verified, not emulator/device UI-tested.

## 2.60.1 / cache v116 — local open-source visual finish

User requested open-source polish, reviewed/tested before execution/deployment.
Read docs/SKILLS.md and credits first; no third-party setup scripts, framework
migration, CDN, new account integration or paid skill workflow. Fourteen Lucide
SVG icons, pinned to the commit recorded in credits, bundled as a single local
sprite with ISC/Feather MIT notices. Start's thirteen destinations retain labels,
numbering and keyboard operation; icons are decorative. Refine card rhythm, input
focus, balanced title, 44px+ controls and Stop affordance. Existing theme tokens
supply background/panel/accent (60/30/10), and Glass retains translucent surfaces.
Minimal/Legacy, all theme/background choices and reduced-motion behaviour remain.

Found/fixed Start APK link still downloading 2.53 instead of published 2.60.
Corrected old Wikipedia-only introduction/help copy to describe connected AI and
available server search sources without pretending all indexes are configured.
No API/model/key/Android binary changes; hosted APK WebView gets new visuals after
Render deployment. Cache refresh includes sprite/license.

Validation before merge: 878 automated tests + secrets/offline/syntax/diff checks.
Chromium appearance gate passes all 17 themes, ten distinct paintings, thumbnail
loading, independent artwork and Glass/Minimal persistence. New rendered gate
check-start-polish.mjs verifies every SVG has real drawn geometry and Glass/Minimal
Start has no horizontal overflow at 390/768/1366px, correct APK link, no page errors.
Phone screenshot reviewed and nested input border corrected. No claim of exhaustive
bug freedom, full 33-language copy or native physical-device UI testing.

## 2.61.0 / cache v118 — PPTX uploads
PPTX was explicitly blocked; add inert local PowerPoint slide-text extraction via
existing vendored fflate (no new dependency). Read presentation slide IDs and local
relationships to preserve authored order, not ZIP/filename order. Explicit page
markers retain slide numbers in existing text index. Ignore images, notes, layout,
animations and arbitrary relationships; no external fetch/HTML insertion. Reject
macros, embedded objects, path traversal, duplicate selected entries, DTD/entities,
missing slides, nonstandard main MIME and oversized/overexpanded XML (8MiB combined,
2048-entry bound, 200x with 64KiB floor). Old .ppt/.pptm and image OCR not supported.
Keep ten-book / 50 MB batch limit and all existing themes/routes/chat recovery.
Update English/Telugu/Hindi labels; Android native picker MIME needs new 2.61 APK.
882 tests/offline/secrets pass, actual Chromium PPTX library import and persisted
slide order/searchable chunks pass, prior DOCX/chat browser gate passes. No claim
of physical-device validation or PowerPoint layout rendering. Render deployment
remains user controlled; new versioned module is included in offline cache.

## 2.62.0 / cache v119 — coordinated study workspace

User selected all four proposed upgrades. Improve existing systems rather than
introducing duplicate menus/readers or a component framework:

- **Command menu:** unordered multiword matching (e.g. `powerpoint upload`), live
  result count/keyboard instructions, Home/End within results, Start and Studio
  destinations, active-page semantics and locally bundled Lucide navigation icons.
  Existing arrows/Enter/Escape/focus trap and Ctrl/Cmd+K retained. Fixed the real
  double-toggle bug: premium key handler now respects `defaultPrevented` from
  the main shortcut handler. Both handlers previously could toggle Ctrl+K.
- **Reader:** one persistent bookmark per book with return/remove actions; labelled
  position progress, visible type-size readout alongside existing A-/A+, and
  reversible focus reading that hides page list/notes without deleting drafts.
  Citation opening still overrides resume; non-contiguous page labels preserved.
  New bookmark/reader labels translated in English/Telugu/Hindi, existing fallback
  policy retained for other languages (not full 33-language translation coverage).
- **Study shelf:** Start shows up to three saved, previously opened books ordered
  by last visit; resume uses existing reader state. First-visit/no-reading state
  offers Library, not invented progress. Deleted books excluded. Existing books
  without timestamps remain eligible after books with timestamps. Position refreshed
  when closing reader and opening Start. No content uploaded or new analytics.
- **Visual finish:** existing licensed Lucide sprite now used in Library/Quiz/Settings
  headers and command navigation; themed panels, deliberate spacing, focus rings,
  wrapped controls and minimum 44px form/reader controls. Reuse existing 60/30/10
  theme tokens and reduced-motion-aware shell, no new animation loop/framework/CDN.
  Preserve Glass default, Minimal, backgrounds and all 17 themes.
- **Found during screenshot review:** `safeUrl('')`/undefined could resolve to this
  site's current address, producing a bogus original-web-source reader link for
  local books. Reject missing/blank/non-string addresses; regression added.

Read docs/SKILLS.md and existing licence record before implementation. Four skills
inform restraint, one palette, consistent ink shapes and no paid video pipeline;
no external skill scripts executed. No new source dependency: Lucide assets were
already pinned/licensed locally; implementation CSS/JS is original. No native
wrapper changes/APK rebuild or data-schema migration required. Local-storage
bookmarks/history may not persist where browser storage is blocked; reading still
works, bookmark warns that it is session-only. This does not repair historical
broken indexes or claim all other app bugs are gone.

Verification: 886 tests + secrets/offline/syntax/diff pass. Real Chromium workspace
gate covers no-reading state/returning shelf, actual Ctrl+K, unordered search and
keyboard selection, Studio clean URL, non-contiguous resume/bookmark/progress/focus,
reload persistence, no fake source, and Start/Library/Quiz/Settings plus reader
at 390/768/1366 widths without horizontal overflow/page errors. Screenshots reviewed
for phone shelf and focused reader. Existing appearance gate: all17themes/tenpaintings,
background independence and Minimal persistence pass. Actual PPTX and DOCX imports,
chat timeout/Stop/retry fixture and ten-book/50MB batch regression pass. Mocked AI,
no physical-device/live-provider proof. Render deployment remains user-controlled.

## 2.62.1 / cache v120 — simple, local-first Play

User reported excessive Play complexity and latency. No guarantee of universal
few-ms latency: physical phones, browser scheduling/paint, first download, Render
cold starts and online matchmaking are separate from synchronous local actions.

- Four one-tap local choices: Quick quiz, Maths, Word scramble, Chess. Start with
  five challenge rounds. Preserve subject/difficulty/length/daily/chess-side/shared
  board settings, custom start and local records under a collapsed optional panel.
  Preserve full reviews/hints/undo/export; no destructive loss of existing features.
- Multiplayer explicitly optional inside its own disclosure. Delay lobby rendering
  and automatic Play-entry social refresh while collapsed. Invitations/open-game
  events expand it; existing online server validation is unchanged. No claim that
  opening Play disables all account-wide social polling elsewhere in the app.
- Cache terminal chess status for the same immutable board/history length instead
  of recalculating on every piece selection/thinking repaint. Probe whether any
  legal move exists using an early-return helper at evaluation leaves instead of
  generating/filtering every legal move. Preserve mate/stalemate checks, validate
  equivalence over legal play and terminal fixtures, not just a time-only test.
- Reuse an idle chess worker across turns; cancel/terminate in-flight work when
  leaving/undoing/restarting. Ignore stale results. Budget worker search at20ms easy/
  80ms stronger (cooperative checks, not a hard realtime cap). A worker silent for
  1.5s gets terminated and a basic legal fallback unlocks play. No artificial sleep.
- Shorter introductory copy, collapsed online/advanced panels, accessible summaries,
  44px+ controls, two-column phone choices; existing theme tokens and offline assets.
  New chooser/summary strings EN/TE/HI with existing fallback for other languages;
  older game prompts still have existing language coverage, not fully translated.

### Reproducible checks and limits
`npm run check`: 888tests, secrets, offline all pass. JS syntax/diff checks pass.
New Chromium `tools/check-play-speed.mjs`: one-click local starts, no setup/online
panel initially open, zero `/api/games/` requests, three screen widths, real repeated
chess replies use one worker, silent-worker recovery, canceled work cannot replace
a newly started quiz, optional guest multiplayer gate accessible. Existing full
`check-solo-games.mjs`: four games/rules/reviews/daily/scoring/keyboard/progress/export/
local records plus real cached OFFLINE worker reply and no gamesAPI requests pass.

On this sandbox's Chromium, final sample synchronous handlers were 2.2–14.4ms;
callbacks at next animation frame were4.8–19.2ms (not measured physical paint).
Chess piece-selection through reply DOM update48.5ms cold,18.4ms then10.7ms warm.
Separate run had a20.1ms word-start handler. These are small local samples, not
p95 metrics, phone/network measurements, an SLA or a promise of fixed few-ms input.
Node opening-position engine samples also improved: pre-change normal search about
17–21ms warm vs roughly4–9ms after warmup, with cold/JIT variability. Cold workers
and slower devices can be higher. Avoid displaying a made-up latency badge.

No native code/APK rebuild/dependency/schema change. Render redeploy from main is
still user-controlled; screenshots reviewed locally, not live production proof.

## 2.62.2 / cache v121 — Vercel deep-link availability hotfix

Prioritize latest user report of Vercel page-not-found/crashes at /play and /ask.
Existing stable domain is not replaced per turn. Connector confirms production
project test2 still owns vignanvidyanikethanai.vercel.app and latest main deployment.
Direct live HTTP fetch failed from this environment; READY is not an HTTP proof.

- Explicit static buildCommand/outputDirectory (dist) removes implicit npm-start/
  Node runtime detection ambiguity. Copy only public precache-manifest files plus
  shell/worker/manifest. No backend, tests, env, hidden configuration or credentials.
- Exact app-screen rewrites to clean root `/` rather than `/index.html` under
  cleanUrls=true; API rewrite remains ahead and points to existing Render backend.
  No catchall rewrite that hides missing JS/assets as HTML. Add /ask→/ai redirect
  on Vercel/Node and recognize /ask in the client; /ai remains canonical.
- Recover cached known-screen navigation on host404 as well as5xx. Unknown page404
  remains404. Unit VM test proves this; not a claim to fix all crashes.
- Exclude generated dist/.vercel and hidden directories from precache. Removed
  previously included .impeccable/config.json (design metadata, not credentials).
  .well-known/security.txt retained. Cache count now588. Generated dist is ignored.

891tests + secrets/offline/syntax/diff pass. Build outputs473 public files (~17MB).
New local built-output harness verifies all13 app paths return shell and real
Chromium /play /ask /ai direct-load + refresh render without page errors; missing
assets remain404. This harness applies explicit configuration locally and is not
actual Vercel edge execution. No production liveHTTP/physicalphone/crash-memory
profile verification. Render main redeploy still usercontrolled. No APK reinstall,
book deletion, local storage clearing or account data migration required.

Previous request for full-language UI remains unfinished: navigation translations
and many hardcoded/dynamic strings still differ in coverage. Do not describe this
availability hotfix as completing33languages or all crash/latency issues. The short
chart bullets were supplied in chat separately.

## 2.63.0 / cache v124 — progress actually syncs

The complaint was "I did a quiz on Render and it didn't sync to Vercel". Both
deployments write to the same Supabase project, so the data was never in two
places: `record_vignan_result` had already stored the quiz. What was missing was
the read. Progress was a **send-only** channel — `syncProgress()` posted every
finished quiz and nothing ever fetched it back, so a second device signed into the
same account opened an empty Progress screen while the server held the history.

Four things changed.

**The account is read, not just written.** `mergeServerProgress()` folds the
account's history into the device's, and `reconcileProgress()` runs it on every
session — page load, sign-in, and after each quiz. The merge rule is one line: an
entry that exists only on the server is added; an entry that exists in both is
counted once. Nothing already on the device is ever dropped, because a quiz taken
offline is real and losing it to a sync would be worse than the bug.

**Results are matched on two keys, not one.** The first version of the merge
matched on the result id alone, and a local entry with an id beside a server entry
without one double-counted the quiz. Both the id (exact, but only for results
recorded after this change) and the content (topic + day + percent, which works
for everything older) are now consulted, and either match is enough.

**The history keeps what the Progress screen needs.** The stored entry was topic,
percent, day and date — so a device restored from the account would have shown
"20%" beside "0 / 0 marks". Score, total and xp are stored now. An entry recorded
before this change has no such fields, and the client reads a missing value as
**unknown, never as zero**, so accuracy is not computed from a hole.

**A retry is not a second quiz.** Sync can fail after the server has committed —
a lost reply looks like a failure. `p_result_id` makes `record_vignan_result`
idempotent per account, and the local JSON store follows the same rule so a school
switching backends does not get a different count for the same results.

Migration: `supabase/migrations/20261202000000_progress_sync.sql`. It replaces the
function and drops the seven-argument overload, so there is one implementation
rather than two that can disagree. Applied to the project already.

Not solved, and worth saying plainly: a session cookie is host-only, so
`vignanvidyanikethanai.vercel.app` and the Render host hold **separate logins**.
Signing in on both with the same username now shows the same progress, because the
account is read — but it is still two sign-ins. One shared domain, or a redirect
from one host to the other, is the real fix and is not done here.
