import json,sys,collections
d=json.load(open(sys.argv[1]))
print('GLASS near (Alex/partner/none of 544, chaser switches per trial)')
for r in d['glass']:
    if r['side']=='near': print(' ',r['stage'],r['v'],r['alex'],r['partner'],r['none'],r['switchesPerTrial'],'replay',r['replays'])
agg=collections.defaultdict(lambda:[0,0,0,0,0,0])
for r in d['auto']:
    k=(r['stage'],r['side'],r['v']);a=agg[k];a[0]+=r['points'];a[1]+=r['nearWins'];a[2]+=r['switchesPerPoint']*r['points'];a[3]+=r['secondBounce'];a[4]+=r['hits'];a[5]+=r['replays']
print('AUTO (6 scenes x seeds): points, nearWins, flight switches/pt, second-bounce points, strokes, replay parity')
for k,a in sorted(agg.items()): print(' ',k,a[0],a[1],round(a[2]/a[0],3),a[3],a[4],a[5])
