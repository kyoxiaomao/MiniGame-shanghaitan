# -*- coding: utf-8 -*-
"""对白语音批量生成: 解析 acts/*.json -> edge-tts 合成 -> 回填 voice 字段

用法:
  python gen_dialogue_audio.py                # 全量(跳过已生成)
  python gen_dialogue_audio.py act_03_01      # 只生成指定 act
  python gen_dialogue_audio.py --force        # 强制重新生成(换音色后用)
  python gen_dialogue_audio.py --list         # 只列出待生成清单, 不合成

语音规格: edge-tts 原生输出 24kHz 单声道, 48kbps, 与项目 BGM 同档。
输出: assets/bundles/chapter01/audio/dialogue/<act_id>_<序号>.mp3
回填: acts json 的 say 命令写入 "voice": "audio/dialogue/<文件名>"
"""
import asyncio
import json
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
ACTS_DIR = ROOT / "assets" / "bundles" / "chapter01" / "acts"
VOICE_DIR = ROOT / "assets" / "bundles" / "chapter01" / "audio" / "dialogue"
VOICE_MAP_FILE = ROOT / "tools" / "voice_map.json"

RETRY = 3
CONCURRENCY = 2


def load_voice_map() -> dict:
    return json.loads(VOICE_MAP_FILE.read_text(encoding="utf-8"))


def act_say_items(act: dict) -> list[tuple[int, dict]]:
    """返回 (command 索引, say 命令) 列表"""
    out = []
    for i, cmd in enumerate(act.get("commands", [])):
        if cmd.get("type") == "say" and cmd.get("text"):
            out.append((i, cmd))
    return out


def voice_file_name(act_id: str, seq: int) -> str:
    return f"{act_id}_{seq}.mp3"


async def synth_one(text: str, voice: str, out_path: Path, proxy: str) -> bool:
    data = b""
    for attempt in range(RETRY):
        try:
            comm = edge_tts.Communicate(text, voice, proxy=proxy)
            async for chunk in comm.stream():
                if chunk["type"] == "audio":
                    data += chunk["data"]
            if len(data) > 1000:
                out_path.write_bytes(data)
                return True
            data = b""
        except Exception as e:
            print(f"    重试 {attempt + 1}: {type(e).__name__} {str(e)[:80]}")
            await asyncio.sleep(2)
    return False


async def process_act(act_file: Path, voices: dict, default_voice: str, proxy: str, force: bool) -> None:
    act = json.loads(act_file.read_text(encoding="utf-8"))
    act_id = act["id"]
    items = act_say_items(act)
    if not items:
        return

    changed = False
    tasks = []
    for seq, (cmd_idx, cmd) in enumerate(items):
        speaker = cmd.get("speaker", "旁白")
        voice = voices.get(speaker, default_voice)
        if not voice:
            cmd.pop("voice", None)
            continue
        fname = voice_file_name(act_id, seq)
        out_path = VOICE_DIR / fname
        res_key = f"audio/dialogue/{fname.removesuffix('.mp3')}"
        if cmd.get("voice") != res_key:
            cmd["voice"] = res_key
            changed = True
        if force or not out_path.exists():
            tasks.append((seq, cmd["text"], voice, out_path, speaker))

    if tasks:
        print(f"{act_id}: 待合成 {len(tasks)} 句")
        sem = asyncio.Semaphore(CONCURRENCY)

        async def run(seq, text, voice, out_path, speaker):
            async with sem:
                ok = await synth_one(text, voice, out_path, proxy)
                mark = "OK" if ok else "FAIL"
                print(f"    [{mark}] {speaker}: {text[:14]}… -> {out_path.name}")
                return ok

        results = await asyncio.gather(*[run(*t) for t in tasks])
        failed = results.count(False)
        if failed:
            print(f"  {act_id}: {failed} 句失败, 重跑脚本即可续传")
    else:
        print(f"{act_id}: 无需生成")

    if changed:
        act_file.write_text(json.dumps(act, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    force = "--force" in sys.argv
    list_only = "--list" in sys.argv

    vm = load_voice_map()
    voices = vm.get("voices", {})
    default_voice = vm.get("default_voice", "zh-CN-YunjianNeural")
    proxy = vm.get("proxy", "")

    VOICE_DIR.mkdir(parents=True, exist_ok=True)
    act_files = sorted(ACTS_DIR.glob("*.json"))
    if args:
        act_files = [f for f in act_files if f.stem in args]
        if not act_files:
            print(f"未找到 act: {args}")
            return

    print(f"共 {len(act_files)} 个 act 文件, 输出目录: {VOICE_DIR.relative_to(ROOT)}")
    for f in act_files:
        if list_only:
            act = json.loads(f.read_text(encoding="utf-8"))
            items = act_say_items(act)
            if items:
                print(f"  {act['id']}: {len(items)} 句 -> " + ", ".join(
                    f"{c.get('speaker', '旁白')}({voices.get(c.get('speaker', '旁白'), '') or '无'})" for _, c in items))
            continue
        await process_act(f, voices, default_voice, proxy, force)

    files = list(VOICE_DIR.glob("*.mp3"))
    total = sum(f.stat().st_size for f in files)
    print(f"\n语音目录总大小: {total / 1024 / 1024:.2f} MB ({len(files)} 个文件)")


if __name__ == "__main__":
    asyncio.run(main())
