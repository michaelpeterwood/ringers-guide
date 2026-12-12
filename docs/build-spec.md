# The Ringer's Guide: build specification, notebook look

Updated 12 Dec 2026. This is the build spec for the notebook look as it stands in code on `claude/project-thread-5cn1sk`, with pull requests #10 (old design pages retired, design check covers every notebook page) and #11 (sideways phones, Larger Text). It replaces the parts of the earlier "Ringer's Guide build specification" doc that describe the older look; the table at the end says which parts still hold.

The house rules are in `docs/house-rules.md`. Where this spec and a picture disagree, this spec wins. Where the code and this spec disagree, the code is the record and this spec should be corrected.

## Screens and routes

| Screen | Route | Component |
|---|---|---|
| Contents | `#/notebook-contents` | `NotebookContents` (`notebook-pages.tsx`) |
| Staffordshire | `#/notebook-county` | `NotebookCounty` |
| Horton | `#/notebook` | `Notebook` (`notebook.tsx`) |
| Listen to the bells | `#/notebook-listen` | `NotebookListen` |
| Record boards | `#/notebook-boards` | `NotebookBoards` (a blank, labelled specimen) |
| The church | `#/notebook-church` | `NotebookChurch` ("Photograph to come") |
| Ringing chamber, method list, opening board | `#/notebook-chamber` | `NotebookChamber`, `RingLaunch` |
| Ringing | `#/notebook-ringing?rope=3&piece=2` (`&auto=1` rings his bell for him) | `NotebookRinging` |

The default route of the main build is the holding page the live site shows. `try.html` (built with `vite.try.config.ts`) is the self-contained preview of all of the above. `?text=standard|large|larger` on any route sets the text size for checking.

## Screen sizes and layouts

| Screen | Layout |
|---|---|
| iPad sideways (and any sideways screen taller than 600) | The 1180 by 820 stage, scaled to fit. Sizes below are for this stage. |
| iPhone upright, iPad upright | The flowing layout: one column that scrolls up and down. An upright iPad (701 to 1100 wide) draws it 1.5 times. |
| iPhone sideways (600 high or less) | Notebook pages: the flowing layout with the two notebook pages side by side, one at a time at the larger text sizes. Ringing room: a note asks for the phone upright, because the room is too short to ring in at 18pt. |

The queries live in `src/design/layout.ts` (`UPRIGHT`, `SIDEWAYS_PHONE`, `FLOW`). In `notebook.css`, page rules use the flowing query and ringing room rules use the upright query only. The rope layout (`ROPES_WIDE` or `ROPES_PHONE`) is picked when the room loads.

Larger Text: Safari exposes the size chosen in Settings through the `-apple-system-body` system font (17pt at the standard size). `layout.ts` turns that into `--tk`, from 1 to 1.5, and the notebook pages in the flowing layout are drawn that much larger (`zoom`). The stage and the ringing room do not follow it.

## Type

- Handwriting: Caveat 700, drawn with a slant (CSS italic; see the decision in the house rules), contextual alternates off so letters stay steady. Used for every notebook page, its titles and its links.
- Boards: Literata 600 to 700, upright, for chamber controls, the method list, the opening board, the cue, the line and rope numbers.
- Smallest text as drawn: 24pt on the iPad stage, 18pt in the flowing layout.

| Role | iPad stage | Flowing layout (phone) |
|---|---|---|
| Body handwriting | 28 | 20 |
| Page title | 96 to 150 | 56 to 72 |
| Links and rows | 35 to 38 | 24 to 26 |
| "Look to" (main action on Horton) | 100 | 58 |
| Chamber and ringing boards | 27 to 28, 64 high | 19 to 24, 48 to 60 high |
| Pencil notes | 30 to 34 | 20 to 22 |

## Colour

| Job | Colour |
|---|---|
| Ink, selected | `#1d1916` |
| Ringing (sally red): "Ring with the band", "Stand", "Look to" | `#8f2a22` with `#4d140f` frame |
| Sound | `#2a4778` |
| His own (gold): his rope number, his records | gold, always with words |
| Followed bell | cool white halo |
| Pencil notes | `#5a534d` and `#4a4541` on paper |
| Boards | ivory `#fbf5e4` to `#e4d6b6`, oak frame `#4a2f18` |
| Timing bloom | sage, ochre, muted russet |

## Components

- **Notebook page** (`.nb`): paper background, two pages (`.nb-left`, `.nb-right`).
- **Link** (`.nb-link`): handwriting with a drawn underline; "← Staffordshire", "Contents".
- **Row** (`.nb-row`): pencil sketch, words, ink arrow; may take two lines. Facts above rows are pencil notes with no line or arrow.
- **Look to** (`.nb-go`): the one main action on Horton, a drawn sally; the pull plays, then the chamber opens.
- **Chamber controls** (`.nc-bar`): method, speed, strokes and pull prompts flow and wrap on the left, "Ring with the band" on the right; they never overlap.
- **Method list** (`.nc-pick`): an ivory board over the room, Rounds and Plain Hunt first.
- **Opening board** (`.rl`): swings in while the band rings a round; tower facts in hand, the method with "Change", six drawn bells with 0 to 3 dots for work, "Not yet" and the ringing button.
- **Ringing bar** (`.nr-bar`): one row of boards along the bottom, one height and one type size.
- **Cue, call, line**: the cue board at the top, calls as painted lettering on the wall, his line on an ivory card.
- **Ropes**: drawn in code, sally and tail end; the tap strip is wider than the drawn rope (at least 44 as drawn).

## Automated checks

`npm run check:design` (in CI on every pull request) builds the preview and opens every screen above at iPad (1180 by 820), upright iPad (820 by 1180), iPhone (393 by 852) and sideways iPhone (852 by 393), and the notebook pages again at the largest text size. It fails on:

- text under 18pt as drawn, after every scaling and zoom
- a tap target under 44 by 44, with no words, with words running past its edge, or covered by something else
- controls that overlap, or text over a control or over other text
- anything off the side of the screen, off the bottom of a screen that does not scroll, or hidden by its box
- all capitals, type under 400, more than two typefaces, under 7:1 contrast on a flat colour
- a script error, or a screen it could not reach

While a board or list is open, only what is on it is judged. Text on paintings and painted boards is checked by eye, not by the script.

## The earlier spec doc, section by section

| Section | Status |
|---|---|
| How to use this | Sizes and screen list replaced by this file |
| Tokens: colour, type, tap sizes | Replaced by this file. Colour jobs unchanged. "Three sizes per screen" and "no italics" dropped for the notebook look |
| Shared components, rules on every screen | Replaced by Components above; the Home pill is gone, every page has a named way back |
| The rope drawing, the room | Still hold |
| Home | Replaced by Contents and Horton |
| Map and county | Only Staffordshire is built; Britain in areas and an area's counties are not |
| Tower page | Replaced by Horton and its three pages |
| Ringing chamber, Method and ringing | Replaced by the chamber, opening board and ringing above; "Stop" is now "Stand" |
| Record board | A blank labelled specimen until a real record is supplied |
| Ringing book | Not built |
| Automated checks | Replaced by Automated checks above |
| Open items | See the handover's "Not done" list |
