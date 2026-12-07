import json, sqlite3, re, collections, sys
K = json.load(open('/tmp/dl/k/package/KANJIS.json'))
GR = {x['literal']: x['grade'] for x in K if x.get('grade') and x['grade'] <= 6}
def kata2hira(s): return ''.join(chr(ord(c)-0x60) if 'ァ'<=c<='ヶ' else c for c in s)
READ = {}
for x in K:
    if x['literal'] not in GR: continue
    rs = set()
    rd = x.get('readings', {})
    for r in rd.get('ja_on', []):
        rs.add(kata2hira(r.replace('-', '')))
    for r in rd.get('ja_kun', []):
        r = r.replace('-', '')
        rs.add(r.split('.')[0])
        if '.' in r: rs.add(r.replace('.', ''))
    READ[x['literal']] = {r for r in rs if r}
DAK = dict(zip('かきくけこさしすせそたちつてとはひふへほ','がぎぐげござじずぜぞだぢづでどばびぶべぼ'))
HAN = dict(zip('はひふへほ','ぱぴぷぺぽ'))
def variants(r):
    out = {r}
    if r[0] in DAK: out.add(DAK[r[0]] + r[1:])
    if r[0] in HAN: out.add(HAN[r[0]] + r[1:])
    for v in list(out):
        if len(v) >= 2 and v[-1] in 'つくちき': out.add(v[:-1] + 'っ')
    return out
VAR = {k: set().union(*[variants(r) for r in v]) for k, v in READ.items()}
def seg(word, reading):
    from functools import lru_cache
    @lru_cache(None)
    def f(i, j):
        if i == len(word): return j == len(reading)
        ch = word[i]
        if ch in VAR:
            return any(reading.startswith(v, j) and f(i+1, j+len(v)) for v in VAR[ch])
        return reading.startswith(ch, j) and f(i+1, j+1)
    return f(0, 0)
HIRA = re.compile(r'^[ぁ-ゖ]+$')
db = sqlite3.connect('/usr/local/lib/python3.13/site-packages/jamdict_data/jamdict.db')
kj = collections.defaultdict(list)
for kid, idseq, text in db.execute('select ID, idseq, text from Kanji'): kj[idseq].append((kid, text))
kn = collections.defaultdict(list)
for kid, idseq, text, nok in db.execute('select ID, idseq, text, nokanji from Kana'): kn[idseq].append((kid, text, nok))
pri = collections.defaultdict(set)
for kid, t in db.execute('select kid, text from KJP'): pri[('k',kid)].add(t)
for kid, t in db.execute('select kid, text from KNP'): pri[('r',kid)].add(t)
kji = collections.defaultdict(set)
for kid, t in db.execute('select kid, text from KJI'): kji[kid].add(t)
kni = collections.defaultdict(set)
for kid, t in db.execute('select kid, text from KNI'): kni[kid].add(t)
knr = collections.defaultdict(set)
for kid, t in db.execute('select kid, text from KNR'): knr[kid].add(t)
# senses misc per entry
smisc = collections.defaultdict(list)
for sid, idseq in db.execute('select ID, idseq from Sense'): smisc[idseq].append(sid)
miscs = collections.defaultdict(set)
for sid, t in db.execute('select sid, text from misc'): miscs[sid].add(t)
BAD_MISC = re.compile(r'archaism|vulgar|derogatory|sensitive|obscure|rude|slang|obsolete|X rated|usually written using kana alone|word usually written using kana', re.I)
def score(ps):
    if not ps: return None
    if not ps & {'ichi1','news1','spec1','spec2','gai1'}: return None
    nf = [int(p[2:]) for p in ps if p.startswith('nf')]
    s = min(nf) if nf else (10 if 'ichi1' in ps else 30)
    if 'ichi1' in ps: s -= 100
    if 'spec1' in ps: s -= 1
    return s
gl = collections.defaultdict(list)
for sid, t in db.execute('select sid, text from SenseGloss'): gl[sid].append(t)
BAD_GLOSS = re.compile(r"\b(minister|diet|cabinet|parliament|election|electoral|stock|securities|shares|interest rate|tax|fiscal|finance|financial|corporat|bureau|ministry|administration|political|politic|party \(|resolution|bill \(|military|troops|armed|weapon|war\b|nuclear|crime|criminal|murder|kill|death|die\b|dead|corpse|suicide|sex|prostitut|drunk|liquor|sake\b|gambl|bankrupt|deficit|debt|lawsuit|prosecut|defendant|arrest|prison|police|suspect|terror|bomb|blood|funeral|grave\b|ghost|devil|demon|hell\b|god\b|buddhis|shinto|religio|sutra|abortion|caucasian|white person|race\b|racial|money \(archaic)", re.I)
poss = collections.defaultdict(set)
for sid, t in db.execute('select sid, text from pos'): poss[sid].add(t)
words = {}
for idseq, ks in kj.items():
    sids = smisc.get(idseq, [])
    if not sids: continue
    if all(any(BAD_MISC.search(m) for m in miscs[s]) for s in sids): continue
    if any(any(re.search('usually written using kana|archaism|vulgar|derogatory', m, re.I) for m in miscs[s]) for s in sids[:1]): continue
    gls = ' ; '.join(g for sid in sids[:2] for g in gl[sid])
    if BAD_GLOSS.search(gls): continue
    p0 = poss[sids[0]]
    if p0 and all(re.search('prefix|suffix|counter|auxiliary|particle', p, re.I) for p in p0): continue
    for kid, text in ks:
        if kji[kid]: continue
        kanjis = [c for c in text if not HIRA.match(c)]
        if not (1 <= len(kanjis) <= 3): continue
        if any(c not in GR for c in kanjis): continue
        if not all(c in GR or HIRA.match(c) for c in text): continue
        s = score(pri[('k',kid)])
        if s is None: continue
        rs = []
        for rid, r, nok in kn[idseq]:
            if nok or kni[rid]: continue
            if knr[rid] and text not in knr[rid]: continue
            if not HIRA.match(r): continue
            if not (2 <= len(r) <= 7) or len(set(r)) > 8: continue
            if not seg(text, r): continue
            if not (pri[('r',rid)] & {'ichi1','news1','spec1','spec2'}): continue
            rs.append(r)
        if not rs: continue
        g = max(GR[c] for c in kanjis)
        if text in words:
            w = words[text]; w['r'] = sorted(set(w['r']) | set(rs), key=lambda x: (x not in rs[:1], x)); w['s'] = min(w['s'], s)
        else:
            words[text] = {'w': text, 'r': rs, 'g': g, 's': s}
for b in ['金子','早','中絶','暗殺','感染','処女','上せる']: words.pop(b, None)
by = collections.defaultdict(list)
for w in words.values(): by[w['g']].append(w)
out = {}
for g in range(1, 7):
    lst = sorted(by[g], key=lambda w: (w['s'], len(w['w'])))
    print(g, len(lst), file=sys.stderr)
    lst = lst[:int(sys.argv[1]) if len(sys.argv) > 1 else 400]
    out[g] = [[w['w'], *w['r']] for w in lst]
json.dump(out, open('/tmp/build/words.json', 'w'), ensure_ascii=False)
for g in range(1, 7): print(g, ' '.join(f"{x[0]}={'/'.join(x[1:])}" for x in out[g][:40]), file=sys.stderr)
