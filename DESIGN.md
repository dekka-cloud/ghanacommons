---
name: Ghana Commons
description: An open library of Ghanaian culture, set in one typeface on a white page, where every picture shows the thing itself and says what it is.
colors:
  paper: "#ffffff"
  ink: "#0b0b0c"
  mute: "#484845"
  dim: "#5a5a57"
  faint: "#d3d3cf"
  line: "rgba(11, 11, 12, 0.14)"
  wash: "#f4f4f2"
  night: "#0c0c0d"
  night-ink: "#f2f1ed"
  night-mute: "#c4c4be"
  night-dim: "#adada7"
  night-faint: "#3b3b39"
  night-line: "rgba(242, 241, 237, 0.18)"
  night-wash: "#171718"
  regions: "oklch(0.56 0.17 149)"
  peoples: "oklch(0.56 0.17 18)"
  names: "oklch(0.56 0.17 280)"
  rhythms: "oklch(0.56 0.17 215)"
  festivals: "oklch(0.56 0.17 345)"
  proverbs: "oklch(0.56 0.17 313)"
  objects: "oklch(0.56 0.17 84)"
  food: "oklch(0.56 0.17 116)"
  places: "oklch(0.56 0.17 247)"
  archives: "oklch(0.56 0.17 182)"
  reading: "oklch(0.56 0.17 51)"
typography:
  display:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(32px, 3.6vw, 48px)"
    fontWeight: 400
    lineHeight: 1.08
    letterSpacing: "-0.04em"
  headline:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(24px, 2.2vw, 30px)"
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: "-0.015em"
  subhead:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "clamp(20px, 1.6vw, 22px)"
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.015em"
  lede:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 400
    lineHeight: 1.42
    letterSpacing: "-0.012em"
  body:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: "normal"
  label:
    fontFamily: "Onest, ui-sans-serif, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.45
    letterSpacing: "normal"
rounded:
  none: "0"
  field: "8px"
  full: "999px"
spacing:
  page: "clamp(20px, 3.4vw, 48px)"
  list: "1200px"
  gutter: "clamp(20px, 3vw, 48px)"
  section: "clamp(72px, 7.5vw, 112px)"
  part: "clamp(56px, 5.6vw, 80px)"
  row: "18px"
components:
  button-play:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    size: "64px"
  button-solid:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.paper}"
    rounded: "{rounded.full}"
    height: "44px"
    padding: "0 20px"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    height: "44px"
    padding: "0 20px"
  button-round:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    rounded: "{rounded.full}"
    size: "36px"
  pick:
    textColor: "{colors.dim}"
    typography: "{typography.title}"
  pick-selected:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  row:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
    padding: "18px 0"
  field:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    height: "44px"
    padding: "0 14px"
---

# Design System: Ghana Commons

## Overview

**Creative North Star: "The Field Guide"**

Ghana Commons works the way a good field guide does: each thing is shown as itself and named beside the picture. Sound is a waveform that fills with colour as it plays. A place is a small drawing of what stands there, a fort, a mosque, a shrine or a stool for a palace, set on the map where it is. A count is a bar chart with the number written on every bar, a dish is a photograph of the dish, and a book is its cover. Nothing on the page asks the reader to learn a code first.

The page is quiet so that the records are loud. There are no cards, panels or tinted boxes, and rows and sections are separated by space alone. Colour is rationed to one hue per collection, used for the mark that matters in a diagram and for the selected state of a control. Museum objects are cut out of their backgrounds and sit straight on the page with a soft shadow, as a thing laid on a table would.

Light is the first theme and dark is a full second one behind the toggle. Four looks are ruled out by the owner: cream paper with serif headings, tourist-board Ghana (kente borders, flag colours, adinkra as wallpaper), the hushed dark museum, and the startup landing page. Dots were tried for the diagrams and rejected.

**Key Characteristics:**
- One typeface, Onest, at weight 400 for text and 500 for headings and row titles.
- Strokes on a line are the drawing vocabulary for every diagram.
- Space divides the page. There are no separator lines, and nothing sits in a box.
- One hue per collection, and ink for the Symbols collection.
- Interactive diagrams start in a useful state, so a visitor sees what pressing will do before pressing.

## Colors

The palette is black type on white paper with eleven hues of equal weight, one for each collection.

### Primary
- **Ink** (`ink`): all text, every waveform bar and place mark that is not selected, the play button, selected controls and the focus ring. In the dark theme it becomes `night-ink`.

### Secondary
- **Collection hues** (`regions`, `peoples`, `names`, `rhythms`, `festivals`, `proverbs`, `objects`, `food`, `places`, `archives`, `reading`): eleven colours at the same lightness and chroma, spaced about 33 degrees apart, so no collection outranks another. A hue marks the accented stroke in a score, the current month in the year band, the lit region on the map, the selected day in the birth calendar and the underline of a selected pick. In the dark theme the lightness rises to 0.76 and the chroma falls to 0.14. Symbols has no hue and uses ink, because adinkra is stamped in black.

### Neutral
- **Paper** (`paper`): the page. There is no second surface colour.
- **Mute** (`mute`): secondary text such as captions, glosses and the second column of a row.
- **Dim** (`dim`): unselected names in the reel and in pick lists, dark enough to pass contrast on paper.
- **Faint** (`faint`): the lake on the map, scrollbars and resting underlines.
- **Line** (`line`): the outline of a control or a player, and the track of a timeline. Never a separator.
- **Wash** (`wash`): the one soft fill, used for the lightest book cover and for skeleton states.
- **Night** (`night`, `night-ink`, `night-mute`, `night-dim`, `night-faint`, `night-line`, `night-wash`): the same roles in the dark theme.

### Named Rules
**The One Hue Rule.** A screen region carries the hue of the collection it belongs to and no other. Set it with `data-c` on the section and read it as the accent.

**The Accent Is a Mark Rule.** The hue colours a mark or a state. It never fills a background behind text, and body text is never coloured.

## Typography

**Display Font:** Onest (with ui-sans-serif, system-ui, sans-serif)
**Body Font:** Onest
**Label/Mono Font:** the system monospace stack, for code on the open data page only

**Character:** Onest is a plain grotesque with open counters and full support for the letters Ghanaian languages need (ɔ, ɛ, ŋ, ɖ, ƒ) with their tone marks. It is self-hosted as a variable font. Text is weight 400, and headings and row titles are 500.

### Hierarchy
Six sizes, held as `--fs-*` variables in `globals.css`. Use one of them for interface text.

- **Display** (`--fs-title`, 32 to 48px, weight 400): page titles.
- **Headline** (`--fs-head`, 24 to 30px, weight 500): section headings on the home and collection pages.
- **Subhead** (`--fs-sub`, 20 to 22px, weight 500): section headings on a record page, proverbs and day names.
- **Title** (`--fs-row`, 18px, weight 500): row titles. Ledes and picks use the same size at weight 400.
- **Body** (`--fs-body`, 16px): running text, held to 68ch.
- **Label** (`--fs-small`, 14px): captions, facts and the second line of a row, usually in mute.

### Named Rules
**The Close Sizes Rule.** Text that sits side by side is never more than two steps apart. Make a title stand out with weight before size.

**The Sentence Case Rule.** Every heading, button and label is in sentence case, including values that the data stores in title case.

**The No Eyebrow Rule.** Nothing small sits above a heading. If a heading needs a label over it, the heading is wrong.

## Layout

Pages run the full width of the window with a side padding of `clamp(20px, 3.4vw, 48px)`. Lists stop at 1200px so their columns stay close together. Content sits on a twelve-column grid with gutters of `clamp(20px, 3vw, 48px)`. A page opens with its title and the lede directly under it. Sections with a diagram split in two, with the list on one side and the diagram it drives on the other, the diagram held in view while the list scrolls.

Lists are rows: 18px of padding above and below, no line between them, a title in the first columns and mute detail in the rest. A section starts with a heading and the space above it: `clamp(72px, 7.5vw, 112px)` on collection pages and `clamp(56px, 5.6vw, 80px)` on record pages.

The home page fills the first screen. The sentence takes the left, a plate for the current collection takes the right with a wide gutter between them, and the collection names run along the bottom in a reel that moves by itself, can be dragged or scrolled, and can be paused. Below 860px the split collapses to one column and the order becomes sentence, reel, plate. Below 560px the rhythm score keeps its part names beside the staves at a smaller size.

## Elevation & Depth

The system is flat. Depth appears in two places only, both on things that are physical objects: cut-out museum pieces and book covers.

### Shadow Vocabulary
- **Object shadow** (`0 18px 20px rgba(0, 0, 0, 0.1)`, and `0 18px 24px rgba(0, 0, 0, 0.55)` in the dark theme): a drop shadow under a cut-out photograph or a book cover, as if it lay on the page.

### Named Rules
**The Laid on the Table Rule.** A shadow means a real object. Interface elements never cast one.

## Shapes

Edges are square and lines are one pixel. The only round forms are controls a finger presses: the play button, the stepper buttons and the solid and ghost buttons are full circles or pills (999px), and text fields have 8px corners. Map pins are squares, and bullets are short strokes 10px wide. Diagrams are built from rectangles and straight lines, and the one circle in the system is the rim of the bowl on the food plate.

## Components

### Buttons
- **Play:** a 64px ink circle with a paper triangle, which shrinks to 0.93 while pressed and swaps to a stop square while sounding. It is the only filled control on most screens.
- **Solid and ghost:** 44px pills. Solid is ink on paper text, and ghost is a hairline outline that darkens to ink on hover.
- **Round:** a 36px outlined circle holding a chevron, used in pairs as a stepper with "3 of 14" between them. Its touch area extends 4px past the outline.
- **Focus:** a 2px ink outline, offset 3px, on every control.

### Picks
- **Style:** a wrapped line of names at title size in dim, with no boxes or pills around them.
- **State:** the selected name turns ink and takes a one-pixel underline in the collection hue. Picks choose a rhythm and filter proverbs by language.

### Rows
- **Style:** 18px padding above and below, the title at title size and details in mute across the remaining columns.
- **State:** on hover the title underlines. The current row turns its title the collection hue.

### Inputs
- **Style:** 44px high, a hairline border, 8px corners, paper background.
- **Focus:** the border turns ink in addition to the focus ring.

### Navigation
- **Style:** the wordmark at weight 600 on the left, a Collections menu in the centre, and search with the theme toggle on the right, all at 15px. The menu opens a plain list of the collections. Below 760px the keyboard hint disappears.

### Score
The rhythm player. Each instrument is a row with its name on the left and its waveform on the right, drawn as thin round-ended bars about a centre line and shaped by how that instrument rings. While the rhythm plays the waveforms fill with the collection hue from left to right, once for every cycle. Beat numbers run underneath, pressing a part's name silences it and fades its row, and a slim slider sets the tempo. The home page shows the same rhythm as one waveform of all its parts.

### Month chart
A bar chart of the year for festivals. Each month is a pale column as tall as the number of festivals in it, with the number above and the month's name below, and the chosen month is in the collection hue. Each column is a button that lists that month's festivals.

### Place marks
Nine solid drawings on a 24 by 24 grid, one for each kind of place: fort, mosque, shrine, palace, church, defence wall, village, grove and historic site. They stand on the map at the place's position and are moved a little apart where they would overlap. The chosen mark grows, takes the collection hue and shows its name, and the key above the map both explains the drawings and filters by them. On the home page the map moves from one place to the next by itself until someone points at it.

### Plates
The right half of the home page. Every collection has one drawn plate, such as the map with a region lit, a week of day names, a waveform with a play button, the month's festivals as a list, or a single book cover. Food has no plate, because a drawing of a bowl says nothing about the dish, and its photographs stay on the food page. A plate has a caption on the bottom left and a stepper on the bottom right, and it always opens with something selected.

## Do's and Don'ts

### Do:
- **Do** show the thing itself: a waveform for sound, a drawing of the building for a place, a photograph for a dish or an object, and words for everything else.
- **Do** write the number or the name on any chart or mark, so that nobody has to work out what a shape stands for.
- **Do** separate things with space.
- **Do** open every interactive diagram with a selection made and a stepper or caption that shows it can change.
- **Do** give every image an `alt`, every diagram a text equivalent, and every piece of Ghanaian-language text a `lang` attribute.
- **Do** keep hover effects inside `@media (hover: hover)` and stop all movement under `prefers-reduced-motion`.
- **Do** credit the maker and name the licence beside every photograph.

### Don't:
- **Don't** draw a line between rows, columns or sections. If two things run together, add space.
- **Don't** stand abstract marks in for things. Dots, tally strokes, stacked dashes and plain square pins were all tried and rejected by the owner, because none of them could be read without an explanation.
- **Don't** illustrate food. Use a photograph of the dish or use its name.
- **Don't** put content in cards, tinted panels or pills, and don't put a count beside a collection name.
- **Don't** set anything in a serif, on cream paper, or in uppercase with wide tracking.
- **Don't** use kente, flag colours or adinkra as borders or wallpaper. A symbol appears as a record with its name and meaning.
- **Don't** put photographs with their own backgrounds in the home page plates. Plates are drawn, and museum pieces appear only as cut-outs.
- **Don't** lead with the JSON or the repository. They belong in the footer and on the open data page.
