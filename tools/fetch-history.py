"""Collect the opening section of every article named in public/history.json, so the app holds the words itself.

The church pages used to ask Wikipedia each time, and stayed blank whenever Wikipedia refused ("too many requests").
Wikipedia limits how fast this may go, so it waits as long as it is told to and can be stopped and run again:
it carries on from data/wikipedia_texts.json. Churches with a performance in public/records.json come first.

Output: public/stories/NN.json, by the last two digits of the Dove id:
  { dove_id: [church, place] }, each either 0 (no article, or not collected yet) or [title, address, opening text].
Whatever is not collected yet is still asked for live.

Usage: python3 tools/fetch-history.py [minutes to collect for, 0 to only write the files]
"""
import json, os, sys, time, urllib.error, urllib.parse, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
KEPT = os.path.join(ROOT, 'data', 'wikipedia_texts.json')
OUT = os.path.join(ROOT, 'public', 'stories')
load = lambda p: json.load(open(os.path.join(ROOT, p), encoding='utf-8'))


def ask(titles):
    q = urllib.parse.urlencode(dict(action='query', format='json', formatversion=2, redirects=1, prop='extracts|info',
                                    inprop='url', exintro=1, explaintext=1, exlimit=20, maxlag=5, titles='|'.join(titles)))
    req = urllib.request.Request('https://en.wikipedia.org/w/api.php?' + q, headers={'User-Agent': 'church-history-builder/1.0'})
    j = json.load(urllib.request.urlopen(req, timeout=30))
    if 'error' in j:
        raise OSError(j['error'].get('code'))
    now = {x['from']: x['to'] for k in ('normalized', 'redirects') for x in j['query'].get(k, [])}
    pages = {p['title']: p for p in j['query']['pages']}
    out = {}
    for t in titles:
        u = t
        for _ in range(3):
            u = now.get(u, u)
        p = pages.get(u)
        out[t] = [p['title'], p['fullurl'], p['extract'].strip()] if p and p.get('extract', '').strip() else None
    return out


def collect(history, kept, minutes):
    rung = {r['tower'] for r in load('public/records.json')}
    first = [t for i in history if i in rung for t in history[i] if t]
    todo = [t for t in dict.fromkeys(first + sorted({t for v in history.values() for t in v if t})) if t not in kept]
    end = time.time() + minutes * 60
    while todo and time.time() < end:
        try:
            kept.update(ask(todo[:20]))
        except urllib.error.HTTPError as e:
            time.sleep(int(e.headers.get('retry-after') or 30))
            continue
        except OSError:
            time.sleep(30)
            continue
        todo = todo[20:]
        save(KEPT, kept)
        time.sleep(6)
    print(len(kept), 'collected,', len(todo), 'to go')


def save(path, value):
    with open(path + '.part', 'w', encoding='utf-8') as f:
        json.dump(value, f, ensure_ascii=False, separators=(',', ':'), sort_keys=True)
    os.replace(path + '.part', path)


if __name__ == '__main__':
    history = load('public/history.json')
    kept = json.load(open(KEPT, encoding='utf-8')) if os.path.exists(KEPT) else {}
    collect(history, kept, float(sys.argv[1]) if len(sys.argv) > 1 else 60)
    os.makedirs(OUT, exist_ok=True)
    for n in range(100):
        tail = f'{n:02d}'
        save(os.path.join(OUT, tail + '.json'), {i: [kept.get(t) or 0 for t in v] for i, v in history.items() if i[-2:] == tail})
