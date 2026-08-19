# -*- coding: utf-8 -*-
"""列出每个 act 的 bg 切换与对白顺序, 核对场景名与剧情语义是否匹配"""
import json
import glob

scenes = json.loads(open(r'd:\wxminiapp\Game02\shanghaitan\assets\resources\data\scenes.json', encoding='utf-8').read())

for f in sorted(glob.glob(r'd:\wxminiapp\Game02\shanghaitan\assets\bundles\chapter01\acts\*.json')):
    d = json.loads(open(f, encoding='utf-8').read())
    seq = []
    for c in d['commands']:
        if c.get('type') == 'bg':
            seq.append('[bg:' + scenes.get(c['res'], c['res']) + ']')
        elif c.get('type') == 'say':
            seq.append((c.get('speaker', '旁白') or '旁白') + ':' + c['text'][:12])
    print(d['id'], ' | '.join(seq))
