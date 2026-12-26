"""Build the offline reading index from licensed archives. Input data only; no upstream code runs."""
import collections, json, re, zipfile, pathlib
root = pathlib.Path(__file__).resolve().parents[1]
base = root / '资料' / '开源项目与校验'
vendor = root / 'web' / 'vendor'
arc = zipfile.ZipFile(base / 'arcanite.zip')
fate = zipfile.ZipFile(base / 'fate-guide.zip')
assert arc.comment == b'c025b97c49e564e16019cafba381375fd1697a17'
assert fate.comment == b'879f1ccdb3115e56615a4ca01b631d5f63d31dc5'
for name, z, path in [('arcanite',arc,'arcanite-main/LICENSE'),('fateguide',fate,'fate-guide-skills-main/LICENSE')]:
    src = z.read(path).decode()
    assert 'MIT License' in src
    (vendor / (name+'-LICENSE.txt')).write_text(src, encoding='utf8')
cards={p[-8:-5]:json.loads(arc.read(p)) for p in arc.namelist() if '/json/tarot/' in p and p.endswith('json')}
ids={v['card_id']:k for k,v in cards.items()}
fg=json.loads(fate.read('fate-guide-skills-main/skills/fateguide-tarot/references/cards.json'))['cards']
assert len(ids)==len(fg)==78 and set(ids)=={c['slug'].replace('-','_') for c in fg}
# Store topic tags only. Do not substitute the divinatory meanings of either modern deck for Waite.
labels={
 '言':r'communicat|express|dialogue|convers|speak|messag|listen|沟通|交流|表达|倾听|对话|说出',
 '约':r'commit|dedicat|contract|obligation|responsib|承诺|责任|义务|忠诚',
 '信':r'trust|honest|decept|betray|truth|诚实|信任|真相|欺骗|背叛',
 '界':r'boundar|limit|restrict|constraint|personal space|界限|边界|限制|束缚',
 '依':r'support|care |nurtur|comfort|security|stability|照顾|支持|安稳|安全感|稳定',
 '衡':r'balanc|fairness|equality|unequal|justice|reciproc|公平|平衡|正义|失衡|互惠',
 '失':r'loss|grief|sorrow|disappoint|regret|missed|失落|失望|悲伤|遗憾|后悔',
 '距':r'separat|isolat|withdraw|distance|solitude|loneli|离别|分离|孤独|独处|退缩',
 '时':r'patien|delay|timing|slow|wait|pause|耐心|等待|延迟|时机|停顿',
 '取':r'choice|decision|option|priorit|choos|decide|抉择|选择|优先|决定',
 '作':r'collaborat|cooperat|team|partnership|共同|团队|伙伴|合作',
 '误':r'unclear|illusion|uncertain|confus|ambigu|doubt|迷茫|不确定|困惑|幻觉|疑虑',
 '始':r'begin|potential|new opportunit|fresh start|launch|initiative|开始|开端|机遇|潜力|机会',
 '变':r'transform|transition|chang|adapt|transform|转变|转型|改变|变动|变化',
 '功':r'reward|recogni|accomplish|success|achiev|成果|成功|收获|成就|认可',
 '践':r'practical|effort|skill|work hard|discipline|diligence|practice|技能|练习|努力|勤奋|自律',
 '载':r'exhaust|burden|overwhelm|stress|burnout|pressure|疲惫|负担|压力|重担|透支',
 '权':r'authority|leader|dominance|power|control|控制|领导|权力|支配',
 '争':r'competi|conflict|argument|struggle|竞争|冲突|矛盾|争执',
 '资':r'financial|money|material|resource|possess|时间投入|物质|金钱|资源|财富'
}
def tags(txt):
    if not isinstance(txt,str) or '[' in txt or 'TO BE' in txt.upper(): return ''
    hits=[(m.start(),k) for k,p in labels.items() if (m:=re.search(p,txt,flags=re.I))]
    return ''.join(k for _,k in sorted(hits)[:4])
def pair(v):return [tags(v.get(k,'')) for k in ('upright','reversed')]
guide={}
for c in fg:
    zh=c['zh']
    guide[ids[c['slug'].replace('-','_')]]=[zh['name']]+[tags(' '.join(zh[k])) for k in ['keywordsUpright','keywordsReversed']]
index={}
rel=collections.defaultdict(set)
stats=collections.Counter()
for key,c in cards.items():
    pos={k:pair(v) for block in c['position_interpretations'].values() if type(block)==dict for k,v in block.items() if type(v)==dict}
    ctx={k:pair(v) for k,v in c['question_contexts'].items() if k in ['love','career','financial','spiritual']}
    index[key]=[pos,ctx,guide[key]]
    for tag,code in [('amplifies','合'),('challenges','逆'),('clarifies','明')]:
        for name,link in c['card_relationships'].get(tag,{}).items():
            dest=ids.get(name) or ids.get(name.removeprefix('the_'))
            phrase=link.get('interpretation','').strip()
            if dest and dest!=key and phrase and '[' not in phrase and 'TO BE' not in phrase.upper():
                rel[key+dest].add(code)
            else:stats['discarded']+=1
# Drop conflicting classifications in either direction. Preserve direction for "clarifies".
edges={}
for key,values in rel.copy().items():
    reverse=rel.get(key[3:]+key[:3],set())
    if len(values)==1 and not {'合','逆'}.issubset(values|reverse):
        edges[key]=next(iter(values))
    else:stats['conflict']+=1
stats.update(cards=len(index),links=len(edges),positions=sum(len(v[0]) for v in index.values()),contexts=sum(len(v[1]) for v in index.values()))
render=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'),sort_keys=True)
out='// Derived tags only. Arcanite and FateGuide MIT, see adjacent LICENSE files.\nwindow.W.readIndex='+render(index)+';\nwindow.W.readLinks='+render(edges)+';\n'
(vendor / 'reading-index.js').write_text(out,encoding='utf8')
print(dict(stats))

