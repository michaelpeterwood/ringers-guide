/** Stage names by number of bells, as ringers use them. */
const STAGE_NAMES: Readonly<Record<number, string>> = {
  3: 'Singles',
  4: 'Minimus',
  5: 'Doubles',
  6: 'Minor',
  7: 'Triples',
  8: 'Major',
  9: 'Caters',
  10: 'Royal',
  11: 'Cinques',
  12: 'Maximus',
};

export function stageName(stage: number): string {
  const name = STAGE_NAMES[stage];
  if (!name) throw new RangeError(`No stage name for ${stage} bells`);
  return name;
}

/** The stages a tower of `bells` can ring, with spare back bells covering. Heaviest stage first. */
export function stagesForTower(bells: number): number[] {
  const out: number[] = [];
  for (let s = Math.min(bells, 12); s >= 3; s--) out.push(s);
  return out;
}
