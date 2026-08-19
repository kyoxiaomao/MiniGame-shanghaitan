# -*- coding: utf-8 -*-
"""校验剧情数据完整性:
1. 所有 act JSON 语法合法
2. jump/next/fail/retry/choice.jump 全部指向存在的幕
3. bg res 在 scenes.json 且图片文件存在
4. 有台词的角色在 characters.json 有立绘(允许例外表)
5. chapters.json 登记幕与文件一致
"""
import json
import sys
from pathlib import Path

BASE = Path(r"d:\wxminiapp\Game02\shanghaitan\assets")
ACTS = BASE / "bundles" / "chapter01" / "acts"
DATA = BASE / "resources" / "data"

# 允许没有立绘的说话人(保留当前立绘)
NO_PORTRAIT_OK = {"旁白", "玩法", "茶客"}

errors = []
warns = []

scenes = json.loads((DATA / "scenes.json").read_text(encoding="utf-8"))
characters = json.loads((DATA / "characters.json").read_text(encoding="utf-8"))
endings = json.loads((DATA / "endings.json").read_text(encoding="utf-8"))
chapters = json.loads((BASE / "data" / "chapters.json").read_text(encoding="utf-8"))

act_files = sorted(ACTS.glob("act_*.json"))
act_ids = set()
acts = {}
for f in act_files:
    try:
        data = json.loads(f.read_text(encoding="utf-8"))
    except Exception as e:
        errors.append(f"[json] {f.name} 语法错误: {e}")
        continue
    if data.get("id") != f.stem:
        errors.append(f"[id] {f.name} 内部 id={data.get('id')} 与文件名不一致")
    act_ids.add(data["id"])
    acts[data["id"]] = data

# 幕间引用
for aid, act in acts.items():
    if "retry" in act:
        if act["retry"] not in act_ids:
            errors.append(f"[retry] {aid} → {act['retry']} 不存在")
        continue
    for cmd in act["commands"]:
        t = cmd.get("type")
        if t == "jump":
            if cmd["to"] not in act_ids:
                errors.append(f"[jump] {aid} → {cmd['to']} 不存在")
        elif t == "choice":
            for opt in cmd["options"]:
                if opt["jump"] not in act_ids:
                    errors.append(f"[choice] {aid} → {opt['jump']} 不存在")
        elif t == "dayEnd":
            for key in ("next", "fail"):
                if cmd[key] not in act_ids:
                    errors.append(f"[dayEnd] {aid}.{key} → {cmd[key]} 不存在")
        elif t == "bg":
            res = cmd["res"]
            if res not in scenes:
                errors.append(f"[bg] {aid} res={res} 不在 scenes.json")
            img = BASE / "bundles" / "chapter01" / "bg" / f"{res}.jpg"
            if not img.exists():
                errors.append(f"[bg] {aid} 图片缺失: {res}.jpg")
        elif t == "say":
            who = cmd.get("speaker")
            if who not in NO_PORTRAIT_OK and who not in characters:
                warns.append(f"[say] {aid} 说话人「{who}」无立绘映射")
            if not cmd.get("text"):
                errors.append(f"[say] {aid} 空文本")

# 立绘资源存在性
for who, res in characters.items():
    p = BASE / "bundles" / "chapter01" / "char" / f"{res}.png"
    if not p.exists():
        errors.append(f"[char] {who} → {res}.png 文件缺失")

# 结局表
for e in endings["endings"]:
    res = e.get("actorRes")
    if res and not (BASE / "bundles" / "chapter01" / "char" / f"{res}.png").exists():
        errors.append(f"[ending] {e['id']} 立绘缺失: {res}")
    if not e.get("when"):
        pass  # 兜底分支
    if "when" not in e and e is not endings["endings"][-1]:
        warns.append(f"[ending] {e['id']} 无条件且非末位,永不触发")

# chapters.json 与文件一致
registered = set()
for ch in chapters["chapters"]:
    registered.update(ch["acts"])
    if ch["entry"] not in act_ids:
        errors.append(f"[chapters] 入口 {ch['entry']} 不存在")
missing = act_ids - registered
extra = registered - act_ids
if missing:
    errors.append(f"[chapters] 未登记的幕: {sorted(missing)}")
if extra:
    errors.append(f"[chapters] 登记了不存在的幕: {sorted(extra)}")

print(f"幕文件:{len(act_files)}  场景:{len(scenes)}  角色:{len(characters)}  结局:{len(endings['endings'])}")
for w in warns:
    print("WARN ", w)
if errors:
    for e in errors:
        print("ERROR", e)
    sys.exit(1)
print("=== 数据校验全部通过 ===")
