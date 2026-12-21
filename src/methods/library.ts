/**
 * The app's methods library (E-01).
 *
 * At build time the Central Council XML is checked and turned into one small
 * JSON file per stage. Each method is kept as title, place notation and the
 * length of its plain course; rows are always generated from the notation when
 * it is rung. Rounds and Plain Hunt are built in and not stored here.
 */

import type { Method } from '../ringing/method';
import { parsePlaceNotation, plainCourse, rowToString } from '../ringing/placeNotation';
import type { RawMethod } from './cccbrXml';

export const LIBRARY_STAGES = [4, 5, 6, 7, 8, 9, 10, 11, 12] as const;

/** [title, place notation, changes in the plain course] */
export type StageEntry = readonly [title: string, notation: string, plainCourse: number];

export interface StageFile {
  stage: number;
  /** Where the data came from, for the credits. */
  source: { name: string; url: string; retrieved: string };
  methods: readonly StageEntry[];
}

export interface CheckFailure {
  title: string;
  stage: number;
  problem: string;
}

/**
 * Check a library entry by ringing it: the notation must parse, the lead must
 * be the length the library gives, the lead head must match, and the plain
 * course must come round.
 */
export function checkEntry(raw: RawMethod, maxRows = 20000): { entry: StageEntry } | { failure: CheckFailure } {
  const fail = (problem: string) => ({ failure: { title: raw.title, stage: raw.stage, problem } });
  try {
    const lead = parsePlaceNotation(raw.notation, raw.stage);
    if (raw.lengthOfLead !== null && lead.length !== raw.lengthOfLead) {
      return fail(`lead is ${lead.length} changes; library says ${raw.lengthOfLead}`);
    }
    const course = plainCourse(lead, raw.stage, maxRows);
    if (raw.leadHead !== null && rowToString(course.leadHead) !== raw.leadHead) {
      return fail(`lead head is ${rowToString(course.leadHead)}; library says ${raw.leadHead}`);
    }
    return { entry: [raw.title, raw.notation, course.changes] };
  } catch (e) {
    return fail(e instanceof Error ? e.message : String(e));
  }
}

export interface BuiltLibrary {
  files: StageFile[];
  failures: CheckFailure[];
  /** Entries left out because their stage is outside 4 to 12. */
  skipped: number;
}

export function buildLibrary(raws: readonly RawMethod[], source: StageFile['source']): BuiltLibrary {
  const byStage = new Map<number, StageEntry[]>();
  const failures: CheckFailure[] = [];
  let skipped = 0;
  for (const raw of raws) {
    if (!(LIBRARY_STAGES as readonly number[]).includes(raw.stage)) {
      skipped++;
      continue;
    }
    const result = checkEntry(raw);
    if ('failure' in result) {
      failures.push(result.failure);
      continue;
    }
    const list = byStage.get(raw.stage) ?? [];
    list.push(result.entry);
    byStage.set(raw.stage, list);
  }
  const files = [...byStage.entries()]
    .sort(([a], [b]) => a - b)
    .map(([stage, methods]) => ({
      stage,
      source,
      methods: methods.sort((a, b) => a[0].localeCompare(b[0], 'en')),
    }));
  return { files, failures, skipped };
}

export function stageFileName(stage: number): string {
  return `methods/stage-${stage}.json`;
}

export function toMethod(entry: StageEntry, stage: number): Method {
  return { title: entry[0], stage, notation: entry[1], source: 'cccbr' };
}

/** Load one stage's methods at run time. `baseUrl` is the site's base, e.g. import.meta.env.BASE_URL. */
export async function loadStage(
  stage: number,
  baseUrl: string,
  fetchFn: (url: string) => Promise<{ ok: boolean; status: number; json(): Promise<unknown> }> = fetch,
): Promise<Method[]> {
  const url = baseUrl.replace(/\/?$/, '/') + stageFileName(stage);
  const response = await fetchFn(url);
  if (!response.ok) throw new Error(`Could not load ${url} (${response.status})`);
  const file = (await response.json()) as StageFile;
  if (file.stage !== stage) throw new Error(`${url} holds stage ${file.stage}, not ${stage}`);
  return file.methods.map((e) => toMethod(e, stage));
}
