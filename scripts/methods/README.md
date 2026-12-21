# Methods library (E-01)

The app's methods come only from the Central Council of Church Bell Ringers
methods library, plus Rounds and Plain Hunt, which are built in. This folder
turns the library's XML into one small JSON file per stage
(`public/methods/stage-4.json` to `stage-12.json`): title, place notation and
the length of the plain course. Rows are generated from the notation when a
method is rung; they are never stored or written by hand.

## Build the files

1. Download `CCCBR_methods.xml.zip` from https://methods.cccbr.org.uk/xml/
2. Run, with Node 22.18 or later:

   ```sh
   node --import ./scripts/methods/resolve-ts.mjs scripts/methods/build-library.mjs path/to/CCCBR_methods.xml.zip --retrieved YYYY-MM-DD
   ```

Every method is rung from its place notation and checked against the lead
length and lead head the library gives. The script lists anything it could not
read or that failed a check, and exits with an error if there is any.

## Not done yet

- The reader has only been run on a hand-made sample laid out like the library
  file (in `src/methods/library.test.ts`). It needs a first run on the real
  file; the download host was not reachable from where this was written.
- Whether the JSON files are committed or built in CI each time is still to be
  decided.
- The library's terms of reuse need checking and noting in the app's credits
  before the data ships.
