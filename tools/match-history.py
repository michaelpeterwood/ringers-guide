"""Match every Dove tower to its church's and its place's English Wikipedia article.

Inputs (from Wikidata's query service, see the queries below; save the CSVs in one folder):
  churches.csv  every item in the UK or Ireland that is a church building (P31/P279* Q16970), with coordinates
                and an English Wikipedia article:  item,article,coord
  places.csv    villages, hamlets, towns, cities, civil parishes, suburbs, areas of London and other
                settlements in the UK or Ireland, same columns.
Output: public/history.json  { dove_id: [church article title or "", place article title or ""] }
The app fetches the opening paragraph of each article from Wikipedia when the church page is opened.

A wrong church is worse than none, so a match is made only when it can be confirmed:
  church  the article's own coordinates are within 350 m of Dove's, its title names a church (church,
          cathedral, minster, abbey, priory, chapel) and names the tower's dedication ("Michael" for
          St Michael and All Angels). If several fit, the nearest wins.
  place   the article's title, before any comma or bracket, is the tower's place name, and its own
          coordinates are within 6 km of the tower. If several fit, the nearest wins.

Usage: python3 tools/match-history.py <folder with churches.csv and places.csv>

Queries (run at https://query.wikidata.org/sparql, Accept: text/csv):
  SELECT ?item ?article ?coord WHERE { ?item wdt:P17 wd:Q145 ; wdt:P625 ?coord ; wdt:P31/wdt:P279* wd:Q16970 .
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }      (and again with Q27, Ireland)
  SELECT ?item ?article ?coord WHERE { ?item wdt:P31 wd:<type> ; wdt:P17 wd:Q145 ; wdt:P625 ?coord .
    ?article schema:about ?item ; schema:isPartOf <https://en.wikipedia.org/> . }      (one per place type)
"""
import csv, json, math, os, re, sys
from urllib.parse import unquote

ROOT = os.path.join(os.path.dirname(__file__), '..')

ALIAS = {
    'magd': ['magdalene', 'magdalen'], 'laurence': ['laurence', 'lawrence'], 'lawrence': ['lawrence', 'laurence'],
    'swithun': ['swithun', 'swithin'], 'swithin': ['swithin', 'swithun'], 'nicolas': ['nicolas', 'nicholas'],
    'katharine': ['katharine', 'katherine', 'catherine'], 'catherine': ['catherine', 'katherine', 'katharine'],
    'denys': ['denys', 'denis'], 'petrock': ['petrock', 'petroc'], 'petroc': ['petroc', 'petrock'],
    'editha': ['editha', 'edith'], 'botolph': ['botolph', 'botolf'], 'becket': ['becket', 'thomas'],
}
# Words that do not tell one church from another, so they never count as naming the dedication.
SKIP = set('st s ss and of the ch cath ev ap gt m k v a blessed virgin bv bvm bapt baptist holy church parish former '
           'dedication unknown conf mart in de le ad our great less old new tower angels archangel apostle evangelist '
           'martyr king bishop abbot all saints hallows minster abbey priory chapel cathedral lady'.split())
CHURCHY = re.compile(r'\b(church|cathedral|minster|abbey|priory|chapel|kirk)\b', re.I)


def keys(ded):
    d = ded.lower().replace('&', ' ')
    out = []
    if re.search(r'\ball saints\b|\ball hallows\b', d):
        out.append(['all saints', 'all hallows'])
    for w in re.findall(r'[a-z]+', d):
        if w in SKIP or len(w) < 3:
            continue
        out.append(ALIAS.get(w, [w]))
    return out


def names_church(title, ded):
    t = title.lower().replace("'", '').replace('\u2019', '')
    return any(any(re.search(r'\b' + re.escape(v) + r's?\b', t) for v in alts) for alts in keys(ded))


def fits(title, ded, place):
    """Does this article's title name this tower's church? A cathedral or minster must be called one, and a church
    of England tower never takes a Catholic church's article (Cheadle has both, side by side)."""
    low, d = title.lower(), ded.lower()
    if re.search(r'\bcath\b|cathedral', d):
        return 'cathedral' in low and (names_church(title, ded) or norm(place) in norm(title))
    if 'minster' in d:
        return 'minster' in low and (names_church(title, ded) or norm(place) in norm(title))
    if 'cathedral' in low:
        return False
    if 'catholic' in low and 'catholic' not in d and 'rc' not in d.split():
        return False
    return names_church(title, ded)


def km(a, b, c, d):
    r = math.radians
    return 6371 * math.hypot((r(d) - r(b)) * math.cos((r(a) + r(c)) / 2), r(c) - r(a))


def load(path):
    out = {}
    with open(path, newline='', encoding='utf-8') as f:
        for row in csv.DictReader(f):
            m = re.match(r'Point\(([-\d.eE]+) ([-\d.eE]+)\)', row.get('coord') or '')
            a = row.get('article') or ''
            if not m or not a.startswith('https://en.wikipedia.org/wiki/'):
                continue
            title = unquote(a.rsplit('/wiki/', 1)[1]).replace('_', ' ')
            out[title] = (float(m.group(2)), float(m.group(1)))
    return list(out.items())


def norm(s):
    s = s.lower().replace('-', ' ').replace('.', '').replace("'", '').replace('\u2019', '')
    s = re.sub(r'\bsaint\b', 'st', s)
    return re.sub(r'\s+', ' ', s).strip()


def grid(items, cell):
    g = {}
    for t, (la, lo) in items:
        g.setdefault((int(la / cell), int(lo / cell)), []).append((t, la, lo))
    return g


def near(g, cell, la, lo):
    i, j = int(la / cell), int(lo / cell)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            yield from g.get((i + di, j + dj), ())


def main():
    src = sys.argv[1]
    churches = load(os.path.join(src, 'churches.csv'))
    places = load(os.path.join(src, 'places.csv'))
    cg, pg = grid(churches, 0.01), grid(places, 0.06)
    rows = json.load(open(os.path.join(ROOT, 'data', 'dove_towers.json')))
    out, nc, np_ = {}, 0, 0
    for tid, place, ded, la, lo, *_ in rows:
        if tid in out or la is None or lo is None:
            continue
        best = None
        for t, a, b in near(cg, 0.01, la, lo):
            d = km(la, lo, a, b)
            if d <= 0.35 and CHURCHY.search(t) and not t.lower().startswith('list of') and fits(t, ded, place):
                if not best or d < best[0]:
                    best = (d, t)
        church, cd = (best[1], best[0]) if best else ('', 9)
        want = norm(re.split(r'[,(]', place)[0])
        best = None
        for t, a, b in near(pg, 0.06, la, lo):
            if norm(re.split(r'[,(]', t)[0]) != want:
                continue
            d = km(la, lo, a, b)
            if d <= 6 and (not best or d < best[0]):
                best = (d, t)
        town = best[1] if best else ''
        if church or town:
            out[tid] = [church, town, cd]
            nc += bool(church)
            np_ += bool(town)
    # One church article belongs to one tower: where two towers claim it, only the nearer keeps it.
    owner = {}
    for tid, (church, _, d) in out.items():
        if church and (church not in owner or d < owner[church][1]):
            owner[church] = (tid, d)
    nc = 0
    for tid, v in list(out.items()):
        if v[0] and owner[v[0]][0] != tid:
            v[0] = ''
        nc += bool(v[0])
        out[tid] = v[:2]
        if not v[0] and not v[1]:
            del out[tid]
    with open(os.path.join(ROOT, 'public', 'history.json'), 'w', encoding='utf-8') as f:
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    total = len({r[0] for r in rows})
    print(f'{total} towers: church article for {nc}, place article for {np_}')


if __name__ == '__main__':
    main()
