# The Ringer's Guide: house rules (notebook look)

Updated 12 Dec 2026 to the notebook look. This replaces the rule file written for the earlier look (Atkinson and Literata on plain cards, a Home pill, no italics). It is written to be pasted over the project's rule file, the `ringers-guide` skill, which can only be changed from Claude's settings.

A gift web app, iPad first and iPhone too, for an elderly English change ringer who can no longer get to the tower. It lets him visit real towers and ring methods again with a band. It is a surprise: never publish it, index it or mention it anywhere public. The site carries `noindex`, and that stays. His home tower is Horton, Staffordshire (St Michael and All Angels, 6 bells).

Project memory holds the current state, decisions and links. Read it first. Where memory and this file differ on a matter of taste, the newer decision in memory wins. Rules marked FIXED do not change without the owner saying so.

## How to work with the owner

- Be succinct, assertive and professional. Push back when something is wrong.
- Before building anything new, find out what he actually wants. Show a whole screen, not parts.
- Report honestly: what was checked, what was not, what you changed.
- No dashes as punctuation in anything written for him.

## 1. Truth (FIXED)

- Never invent facts about real churches, bells, people, records or methods. If a fact is not in hand, show a clearly labelled specimen or leave it out, and say so.
- Real churches appear only as photographs, never as pictures from an image model. Maps are real outlines drawn in code.
- "Find out more" shows sourced material only.
- No streaks, attendance scores or nagging.

## 2. Reading and tapping (FIXED)

- Nothing under 18pt as drawn, at every screen size, after any scaling. Aim for 7:1 contrast wherever text sits on a flat colour.
- Every tappable thing has words on it, looks different from plain facts, and answers at once. Facts are pencil notes; every tappable row ends in an ink arrow.
- Tap and vertical scroll only. No swipes, pinches, long presses or typing where avoidable. Every tap target is at least 44 by 44 as drawn.
- Controls and text never overlap, and nothing runs off the screen, at any screen size.
- Every page has a named way back.
- Speak to him as "you", in sentence case. No all capitals, no type thinner than 400.
- Sizes: iPad sideways is the 1180 by 820 stage. Upright phones and iPads, and sideways phones, get the flowing layout that scrolls (an upright iPad draws it 1.5 times). The notebook pages follow the Larger Text setting where the browser exposes it, up to 1.5 times.

## 3. Colour jobs (FIXED jobs, hues may be restyled)

- Sally red (`#8f2a22`) means ringing: the main action and the ringing boards.
- Blue (`#2a4778`) means sound.
- Gold means his own: his rope number and his records, always with words.
- Selected is dark ink (`#1d1916`). Everything else is neutral.
- The bell he follows has a cool white halo.
- Never use a job colour for anything else on the screen.

## 4. Ringing must be correct (FIXED)

- Bells are numbered from the treble (lightest, 1) to the tenor. Rounds is all bells in order, treble first.
- Each bell strikes once per row. Between one row and the next a bell stays in its place or moves one place only.
- A whole pull is a handstroke (on the sally) then a backstroke (on the tail end).
- Methods and their names come only from the Central Council method library, plus Rounds and Plain Hunt at the top of every list. Generate rows from place notation and test them; never write changes from memory.
- Stage names: Doubles 5, Minor 6, Triples 7, Major 8, Caters 9, Royal 10, Cinques 11, Maximus 12.
- The start: three whole pulls of rounds, then "<method> starts next round", spoken and shown.
- The ringing button is "Stand", never "Stop". It sets the bells at the next handstroke.
- He chooses his own rope; none is preset on a first visit. The follow cue is on by default and can be switched off.
- While ringing, ropes, the line and the follow halo move only as the ringing dictates.
- Being easy to follow while ringing beats every other design goal.

## 5. Every pull answers at once (FIXED)

- Every tap, click or space bar press is a pull. The response is instant, right or wrong.
- A missed pull shows a warning. A second miss within 12 rows breaks the stay, with a small, quick snap.
- Timing feedback is a soft watercolour bloom round the end he pulled: sage when true, ochre when a little out, muted russet when well out.

## 6. Sound and voice

- Strike timing is the product. Schedule every strike ahead on the Web Audio clock, never on timers tied to drawing. Test timing with numbers.
- Audio starts from a tap (Safari rule), keeps time when the screen is busy, and stops when the app is hidden.
- Bell sounds for a real tower are honest: that tower's recording, or a clearly generic ring of the right number of bells.
- All speech is British English, one voice (`sayBritish()`), and silent when the device has none.

## 7. The look

- Pages are an old, well-used ringer's notebook: Caveat 700 handwriting, pencil doodles and notes, ruled rows, no gilt. Titles and tower names are written by hand too.
- The ringing chamber is a storybook oil painting in cool, clear daylight, never yellow or dimmed. The ropes are drawn in code.
- Chamber controls are ivory painted boards with oak frames, set in Literata.
- Calls ("Stand", "That's all") are painted lettering on the wall, never boards that look like buttons.
- Decision for the owner: the handwriting is drawn with a slant (CSS italic). The old rule said no italics. Keep the slant as part of the notebook look, or set the handwriting upright.

## 8. What a ringing room may contain

- A flat boarded ceiling with a hole for each rope. The bells are above, out of sight.
- Allowed: pews or benches, a blanket, books, a mug, a chest, a stool, a basket, a table, coats on pegs, a wall clock, an unlit lantern, flowers, empty boards on the wall.
- Never: bells, bell wheels, ropes in the painting, nooses, banners, statues, lit candles, lettering or people.
- Ropes are drawn by the app: a woolly striped sally and a tail end doubled back into a closed loop. Never a noose or a knot.

## 9. Briefing an image model

- Ask for the whole finished screen as one straight-on picture, then rebuild it in code with real controls and sharp text.
- Every prompt states the purpose, exact contents, exact words in quotation marks (or "no lettering at all"), colours as named hues with hex values, light direction, what must not appear, shape, size and background.
- Attach an approved painting as the style reference.
- Check every result against sections 1 and 8. Name each inaccuracy plainly.
- Crops of image model pictures (row sketches, paper) need clean masters before release.

## 10. Building

- Only `transform` and `opacity` animate (plus blur on the room). Honour Reduce Motion. No motion on things used constantly.
- It must run well on an old iPad: small bundles, no heavy libraries, nothing iOS 15 lacks (no `color-mix`, no SVG filters on moving things).
- `npm run check:design` builds the preview and checks every notebook page and ringing screen at iPad, upright iPad, iPhone and sideways iPhone sizes, and the pages at the largest text size: text size as drawn, tap sizes, words cut off, overlaps, overflow, type and contrast. Keep it passing; never skip a check to get green.
- `npm test` and `npx tsc --noEmit` pass before any pull request.
- Never merge to `main` without the owner: `main` is the live site.

## 11. Before calling anything done

1. Look at it rendered at iPad and iPhone sizes, upright and sideways, at the largest text setting.
2. Confirm sections 1, 2 and 4 by checking, not by assumption.
3. Say what could not be verified here (real device feel, sound by ear).
