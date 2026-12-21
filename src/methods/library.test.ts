import { describe, expect, it } from 'vitest';
import { decodeXmlText, parseCccbrXml } from './cccbrXml';
import { buildLibrary, checkEntry, loadStage, stageFileName } from './library';

// A hand-made sample laid out like the Central Council file, to test the reader
// and the checks. It is not the library: the app's methods come only from the
// real file, run through scripts/methods/build-library.mjs.
const SAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<collection xmlns="http://www.cccbr.org.uk/methods/schemas/2007/05/methods">
  <collectionName>Sample</collectionName>
  <methodSet>
    <properties>
      <stage>6</stage>
      <classification>Bob</classification>
      <lengthOfLead>12</lengthOfLead>
    </properties>
    <method id="s1">
      <name>Plain</name>
      <title>Plain Bob Minor</title>
      <notation>&amp;-16-16-16,+12</notation>
      <leadHead>135264</leadHead>
    </method>
    <method id="s2">
      <title>Wrong Lead Minor</title>
      <notation>x16x16x16,12</notation>
      <leadHead>123456</leadHead>
    </method>
  </methodSet>
  <methodSet>
    <properties><stage>6</stage><classification little="false">Surprise</classification><lengthOfLead>24</lengthOfLead></properties>
    <method id="s3"><title>Cambridge Surprise Minor</title><notation>x3x4x2x3x4x5,2</notation></method>
  </methodSet>
  <methodSet>
    <properties><stage>5</stage><lengthOfLead>10</lengthOfLead></properties>
    <method id="s4"><title>Plain Bob Doubles</title><notation>5.1.5.1.5,125</notation></method>
    <method id="s5"><title>No Notation Doubles</title></method>
  </methodSet>
  <methodSet>
    <properties><stage>16</stage></properties>
    <method id="s6"><title>Too Big Sixteen</title><notation>x1Gx</notation></method>
  </methodSet>
</collection>`;

const SOURCE = { name: 'Sample', url: 'https://example.invalid', retrieved: '2026-12-11' };

describe('reading the Central Council XML (E-01)', () => {
  it('decodes entities', () => {
    expect(decodeXmlText(' &amp;-16 &lt;x&gt; &#65;&#x42; ')).toBe('&-16 <x> AB');
  });

  it('reads each method with its set properties, and notes broken entries', () => {
    const { methods, problems } = parseCccbrXml(SAMPLE);
    expect(methods.map((m) => m.title)).toEqual([
      'Plain Bob Minor',
      'Wrong Lead Minor',
      'Cambridge Surprise Minor',
      'Plain Bob Doubles',
      'Too Big Sixteen',
    ]);
    expect(methods[0]).toEqual({
      id: 's1',
      title: 'Plain Bob Minor',
      name: 'Plain',
      stage: 6,
      classification: 'Bob',
      notation: '&-16-16-16,+12',
      lengthOfLead: 12,
      leadHead: '135264',
    });
    expect(methods[2].classification).toBe('Surprise');
    expect(problems).toEqual([{ where: 'No Notation Doubles', problem: 'missing title, notation or stage' }]);
  });
});

describe('checking and building stage files', () => {
  const { methods } = parseCccbrXml(SAMPLE);

  it('rings each entry and records its plain course', () => {
    expect(checkEntry(methods[0])).toEqual({ entry: ['Plain Bob Minor', '&-16-16-16,+12', 60] });
  });

  it('refuses an entry whose lead head does not match the library', () => {
    const result = checkEntry(methods[1]);
    expect('failure' in result && result.failure.problem).toMatch(/lead head is 135264/);
  });

  it('builds one sorted file per stage from 4 to 12', () => {
    const built = buildLibrary(methods, SOURCE);
    expect(built.files.map((f) => f.stage)).toEqual([5, 6]);
    expect(built.files[1].methods.map((m) => m[0])).toEqual(['Cambridge Surprise Minor', 'Plain Bob Minor']);
    expect(built.files[1].methods[0][2]).toBe(120);
    expect(built.files[0].methods).toEqual([['Plain Bob Doubles', '5.1.5.1.5,125', 40]]);
    expect(built.failures.map((f) => f.title)).toEqual(['Wrong Lead Minor']);
    expect(built.skipped).toBe(1);
  });

  it('loads a stage at run time as methods to ring', async () => {
    const built = buildLibrary(methods, SOURCE);
    const urls: string[] = [];
    const fakeFetch = async (url: string) => {
      urls.push(url);
      return { ok: true, status: 200, json: async () => built.files[1] };
    };
    const loaded = await loadStage(6, '/ringers-guide/', fakeFetch);
    expect(urls).toEqual(['/ringers-guide/' + stageFileName(6)]);
    expect(loaded.map((m) => m.title)).toEqual(['Cambridge Surprise Minor', 'Plain Bob Minor']);
    expect(loaded[0].source).toBe('cccbr');
  });
});
