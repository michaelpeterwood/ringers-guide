/**
 * Read the Central Council methods library XML (methods.cccbr.org.uk/xml).
 *
 * The file groups methods into <methodSet>s that share <properties> (stage,
 * classification, lead length and so on); a <method> can override any of them.
 * This reader is deliberately small and forgiving: it pulls the few fields the
 * app needs and leaves the rest. It has only been run against a hand-made
 * sample so far; see scripts/methods/README.md.
 */

export interface RawMethod {
  id: string | null;
  title: string;
  name: string | null;
  stage: number;
  classification: string | null;
  notation: string;
  lengthOfLead: number | null;
  leadHead: string | null;
}

const ENTITIES: Readonly<Record<string, string>> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

export function decodeXmlText(text: string): string {
  return text
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/&(#x[0-9a-f]+|#[0-9]+|[a-z]+);/gi, (whole, code: string) => {
      if (code[0] === '#') {
        const n = code[1] === 'x' || code[1] === 'X' ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
        return Number.isFinite(n) ? String.fromCodePoint(n) : whole;
      }
      return ENTITIES[code] ?? whole;
    })
    .trim();
}

/** Text of the first <tag> directly in `xml` (not looking inside nested <method>s). */
function field(xml: string, tag: string): string | null {
  const m = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</${tag}>`).exec(xml);
  return m ? decodeXmlText(m[1]) : null;
}

function attribute(openTag: string, name: string): string | null {
  const m = new RegExp(`\\s${name}="([^"]*)"`).exec(openTag);
  return m ? decodeXmlText(m[1]) : null;
}

function int(text: string | null): number | null {
  if (text === null) return null;
  const n = Number(text);
  return Number.isInteger(n) ? n : null;
}

export interface ParseProblem {
  where: string;
  problem: string;
}

export function parseCccbrXml(xml: string): { methods: RawMethod[]; problems: ParseProblem[] } {
  const methods: RawMethod[] = [];
  const problems: ParseProblem[] = [];
  const setPattern = /<methodSet(?:\s[^>]*)?>([\s\S]*?)<\/methodSet>/g;
  for (let set = setPattern.exec(xml); set; set = setPattern.exec(xml)) {
    const body = set[1];
    const propsMatch = /<properties(?:\s[^>]*)?>([\s\S]*?)<\/properties>/.exec(body.replace(/<method[\s>][\s\S]*$/, ''));
    const props = propsMatch ? propsMatch[1] : '';
    const methodPattern = /(<method(?:\s[^>]*)?>)([\s\S]*?)<\/method>/g;
    for (let m = methodPattern.exec(body); m; m = methodPattern.exec(body)) {
      const own = m[2];
      const pick = (tag: string) => field(own, tag) ?? field(props, tag);
      const title = field(own, 'title');
      const notation = field(own, 'notation');
      const stage = int(pick('stage'));
      const id = attribute(m[1], 'id');
      const where = title ?? id ?? `method ${methods.length + problems.length + 1}`;
      if (!title || !notation || stage === null) {
        problems.push({ where, problem: 'missing title, notation or stage' });
        continue;
      }
      methods.push({
        id,
        title,
        name: field(own, 'name'),
        stage,
        classification: pick('classification'),
        notation,
        lengthOfLead: int(pick('lengthOfLead')),
        leadHead: pick('leadHead'),
      });
    }
  }
  return { methods, problems };
}
