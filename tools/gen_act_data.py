# -*- coding: utf-8 -*-
"""从 demo 剧情逐字迁移,生成 Cocos 端全部数据文件:
- bundles/chapter01/acts/act_XX_YY.json × 29
- resources/data/{scenes,characters,endings}.json
- data/chapters.json(章节索引,供校验与扩展)
"""
import json
from pathlib import Path

BASE = Path(r"d:\wxminiapp\Game02\shanghaitan\assets")
ACTS_DIR = BASE / "bundles" / "chapter01" / "acts"
DATA_DIR = BASE / "resources" / "data"
CHAPTER_DIR = BASE / "data"

SCENE_RES = {
    "street": "bg_jietou", "street_busy": "bg_naoshi", "dock": "bg_matou",
    "temple": "bg_chenghuangmiao", "dusk": "bg_muse", "granny": "bg_nongdangkou",
    "night": "bg_yexiang", "pawn": "bg_dangpu", "market": "bg_jishi", "bunshop": "bg_baozipu",
}

# 新旧幕 id 映射
ID = {
    "d1_morning": "act_01_01", "d1_m_dock": "act_01_02", "d1_m_butt": "act_01_03",
    "d1_m_rest": "act_01_04", "d1_noon": "act_01_05", "d1_n_story": "act_01_06",
    "d1_n_beg": "act_01_07", "d1_n_errand": "act_01_08", "d1_dusk": "act_01_09",
    "d1_d_granny": "act_01_10", "d1_d_trash": "act_01_11", "d1_d_sleep": "act_01_12",
    "d1_night": "act_01_13", "fail_d1": "act_01_f1",
    "d2_morning": "act_02_01", "d2_m_pawn": "act_02_02", "d2_m_dock": "act_02_03",
    "d2_m_veg": "act_02_04", "d2_noon": "act_02_05", "d2_n_share": "act_02_06",
    "d2_n_paper": "act_02_07", "d2_n_smell": "act_02_08", "d2_dusk": "act_02_09",
    "d2_d_butcher": "act_02_10", "d2_d_butt": "act_02_11", "d2_d_sleep": "act_02_12",
    "d2_night": "act_02_13", "fail_d2": "act_02_f2",
    "d3_morning": "act_03_01",
}


def nid(old: str) -> str:
    return ID[old]


def bg(key: str) -> dict:
    return {"type": "bg", "res": SCENE_RES[key]}


def say(who: str, text: str, sys: bool = False) -> dict:
    cmd = {"type": "say", "speaker": who, "text": text}
    if sys:
        cmd["sys"] = True
    return cmd


def choice(prompt: str, *opts) -> dict:
    return {"type": "choice", "prompt": prompt,
            "options": [{"text": t, "jump": nid(j)} for t, j in opts]}


def jump(to: str) -> dict:
    return {"type": "jump", "to": nid(to)}


def set_flag(key: str) -> dict:
    return {"type": "setFlag", "key": key}


def food(amount: int, reason: str) -> dict:
    return {"type": "foodChange", "amount": amount, "reason": reason}


def period() -> dict:
    return {"type": "advancePeriod"}


def day_end(cost: int, nxt: str, fail: str) -> dict:
    return {"type": "dayEnd", "cost": cost, "next": nid(nxt), "fail": nid(fail)}


ACTS = {
    "d1_morning": [
        bg("street"),
        say("旁白", "一九四七年,深秋,上海滩。"),
        say("旁白", "寒风卷着报童的吆喝声灌进弄堂。你裹紧单衣,肚子咕噜噜地响。"),
        say("石头", "今天,得弄到吃的。"),
        say("玩法", "每天有 晨·午·暮 三个时辰可以行动,夜里结算口粮。每晚要吃掉 3 个馒头——馒头见底,人就撑不住了。", sys=True),
        choice("清晨,去哪儿讨生活?",
               ("去码头扛麻包", "d1_m_dock"),
               ("沿街捡烟头", "d1_m_butt"),
               ("蹲墙根晒太阳", "d1_m_rest")),
    ],
    "d1_m_dock": [
        bg("dock"),
        say("工头", "小瘪三,也想扛包?麻袋角搭把手,赏你俩杂合馒头!"),
        say("旁白", "你咬牙扛了三趟最沉的。肩头压出红印,手心磨得发烫。"),
        food(2, "工钱换馒头"), period(), jump("d1_noon"),
    ],
    "d1_m_butt": [
        bg("street_busy"),
        say("旁白", "你猫着腰,沿街翻捡烟屁股。一上午串了三十多个,卖给烟纸店。"),
        food(1, "烟头钱换馒头"), period(), jump("d1_noon"),
    ],
    "d1_m_rest": [
        bg("street"),
        say("旁白", "太阳晒在墙根,暖烘烘的。你打了个盹,梦里全是热汤面。"),
        say("旁白", "醒来时,肚子叫得更响了。"),
        period(), jump("d1_noon"),
    ],
    "d1_noon": [
        bg("temple"),
        say("旁白", "城隍庙前人声鼎沸。说书先生一拍醒木,满场喝彩。"),
        choice("晌午,做什么?",
               ("挤进去听说书(免费)", "d1_n_story"),
               ("举着破碗讨钱", "d1_n_beg"),
               ("帮烟纸店跑腿送货", "d1_n_errand")),
    ],
    "d1_n_story": [
        say("旁白", "你说书听得入迷。散场时,茶客们闲聊——"),
        say("茶客", "听说闸北王家包子铺,正缺个老实的小学徒……"),
        set_flag("knowJob"), period(), jump("d1_dusk"),
    ],
    "d1_n_beg": [
        say("老先生", "小囡,拿去吧,买个馒头。"),
        say("旁白", "一枚铜板落进破碗,叮当一响。"),
        food(1, "讨来一枚铜板"), period(), jump("d1_dusk"),
    ],
    "d1_n_errand": [
        say("旁白", "你替烟纸店跑了三条弄堂,掌柜赏你一个菜馒头。"),
        food(1, "跑腿工钱"), period(), jump("d1_dusk"),
    ],
    "d1_dusk": [
        bg("dusk"),
        say("旁白", "暮色把街口染成暗金。远处桥洞下,流浪的人们开始生火。"),
        choice("天快黑了,最后一件事——",
               ("帮阿婆提菜篮过桥", "d1_d_granny"),
               ("翻垃圾堆找吃的", "d1_d_trash"),
               ("钻进桥洞早睡", "d1_d_sleep")),
    ],
    "d1_d_granny": [
        bg("granny"),
        say("阿婆", "囡囡慢点走……亏得你,篮子里的鸡蛋一只没碎。"),
        say("旁白", "阿婆没什么给你,只拍拍你的手背:\u201c好囡有好报。\u201d"),
        set_flag("kind"), period(), jump("d1_night"),
    ],
    "d1_d_trash": [
        bg("night"),
        say("旁白", "你在饭馆后巷翻出半个冷饭团,吹了吹土,吞了下去。"),
        food(1, "半个冷饭团"), period(), jump("d1_night"),
    ],
    "d1_d_sleep": [
        bg("night"),
        say("旁白", "你抱紧膝盖,在桥洞里缩成一团。省下力气,也是活法。"),
        period(), jump("d1_night"),
    ],
    "d1_night": [
        bg("night"),
        say("旁白", "夜深了。桥洞外,黄浦江上汽笛呜咽。"),
        day_end(3, "d2_morning", "fail_d1"),
    ],
    "d2_morning": [
        bg("street"),
        say("旁白", "第二天,天灰蒙蒙的。你数了数口袋里的馒头。"),
        say("石头", "又是硬碰硬的一天。"),
        choice("清晨,怎么谋生计?",
               ("当铺押棉袄(换 3 个馒头)", "d2_m_pawn"),
               ("码头继续扛包", "d2_m_dock"),
               ("菜场捡烂菜叶", "d2_m_veg")),
    ],
    "d2_m_pawn": [
        bg("pawn"),
        say("朝奉", "破棉袄一件,作价三个馒头钱。爱当不当。"),
        say("旁白", "棉袄换成了馒头。这个冬天,会更冷。"),
        food(3, "押了棉袄"), period(), jump("d2_noon"),
    ],
    "d2_m_dock": [
        bg("dock"),
        say("工头", "又是你?行,小身板倒结实。"),
        say("旁白", "第二天扛包,肩上的红印慢慢变成了茧。"),
        food(2, "工钱换馒头"), period(), jump("d2_noon"),
    ],
    "d2_m_veg": [
        bg("market"),
        say("旁白", "菜场收摊,你捡了一兜黄菜叶,蹲在墙角煮了半锅。"),
        food(1, "一锅菜叶"), period(), jump("d2_noon"),
    ],
    "d2_noon": [
        bg("market"),
        say("旁白", "午市散了,地上还飘着油纸包的香气。"),
        say("旁白", "墙角,一个更小的流浪儿小豆子,饿得直哭。"),
        choice("晌午,做什么?",
               ("分他半个馒头(-1)", "d2_n_share"),
               ("帮报馆送晚报", "d2_n_paper"),
               ("蹲茶馆门口闻闻香气", "d2_n_smell")),
    ],
    "d2_n_share": [
        say("旁白", "小豆子捧着半个馒头,狼吞虎咽,眼泪吧嗒吧嗒地掉。"),
        say("石头", "慢点吃,没人抢。"),
        food(-1, "分给小豆子半个"), set_flag("kind2"), period(), jump("d2_dusk"),
    ],
    "d2_n_paper": [
        say("旁白", "你抱着一摞晚报一路小跑,报馆账房赏了一个铜板。"),
        food(1, "送报工钱"), period(), jump("d2_dusk"),
    ],
    "d2_n_smell": [
        say("旁白", "肉包子的香气勾得肚子疼。你咽了咽口水,默默走开。"),
        period(), jump("d2_dusk"),
    ],
    "d2_dusk": [
        bg("dusk"),
        say("旁白", "暮色又起。远处霓虹灯亮了——那是别人的上海。"),
        choice("天黑前,最后一件事——",
               ("帮屠户洗案板", "d2_d_butcher"),
               ("继续捡烟头", "d2_d_butt"),
               ("回桥洞补觉", "d2_d_sleep")),
    ],
    "d2_d_butcher": [
        say("屠户", "案板刮干净,油水下脚随你舀!"),
        say("旁白", "你刮下一碗油汪汪的下脚料,香得直眯眼。"),
        food(2, "油水下脚"), period(), jump("d2_night"),
    ],
    "d2_d_butt": [
        bg("street_busy"),
        say("旁白", "又是三十多个烟屁股。烟纸店掌柜都认得你了。"),
        food(1, "烟头钱"), period(), jump("d2_night"),
    ],
    "d2_d_sleep": [
        bg("night"),
        say("旁白", "早睡早起,省一顿是一顿。"),
        period(), jump("d2_night"),
    ],
    "d2_night": [
        bg("night"),
        say("旁白", "第二夜。你把馒头数了三遍,才敢闭上眼。"),
        day_end(3, "d3_morning", "fail_d2"),
    ],
    "d3_morning": [
        bg("bunshop"),
        say("旁白", "第三天清晨。闸北的晨雾里,包子铺的蒸笼冒着白汽。"),
        say("石头", "三天了……我到底能在这上海滩,撑多久?"),
        {"type": "ending"},
    ],
}

RETRY = {
    "fail_d1": ("act_01_f1", "act_01_01"),
    "fail_d2": ("act_02_f2", "act_02_01"),
}

SCENES = {
    "bg_jietou": "街头", "bg_naoshi": "闹市街边", "bg_matou": "十六铺码头",
    "bg_chenghuangmiao": "城隍庙茶馆", "bg_muse": "暮色街头", "bg_nongdangkou": "弄堂口",
    "bg_yexiang": "夜巷", "bg_dangpu": "当铺", "bg_jishi": "小集市", "bg_baozipu": "闸北·包子铺",
}

CHARACTERS = {
    "石头": "char_shitou", "工头": "char_gongtou", "老先生": "char_laoxiansheng",
    "说书先生": "char_shuoshu", "阿婆": "char_apo", "朝奉": "char_chaofeng",
    "小豆子": "char_xiaodouzi", "屠户": "char_tuhu", "王老板": "char_wanglaoban",
}

ENDINGS = {
    "endings": [
        {
            "id": "good", "badge": "好结局", "title": "学徒石头",
            "actorRes": "char_wanglaoban",
            "when": {"allFlags": ["knowJob"], "kindnessMin": 1, "foodMin": 3},
            "text": "王老板掀开蒸笼,白汽扑了你一脸:\u201c听阿婆说,你帮人提篮、还分馒头给更小的孩子?这样的人,留下当学徒吧。\u201d\n\n你有了热饭,有了铺,第一次睡得踏实。",
        },
        {
            "id": "free", "badge": "普通结局", "title": "闯闸北",
            "when": {"foodMin": 5},
            "text": "你攒下五个馒头当盘缠,决定离开这片街区,去闯更大的码头。\n\n流浪没有结束,但你已经学会了怎么活下去。",
        },
        {
            "id": "hard", "badge": "续章结局", "title": "太阳照常升起",
            "text": "你嚼着最后一口干粮,走进晨雾里。日子还得一天一天地熬。\n\n这,就是流浪的日子。",
        },
    ]
}


def dump(path: Path, data) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"wrote {path.relative_to(BASE.parent)}")


def main() -> None:
    for old_id, cmds in ACTS.items():
        dump(ACTS_DIR / f"{ID[old_id]}.json", {"id": ID[old_id], "commands": cmds})
    for old_id, (new_id, retry_to) in RETRY.items():
        dump(ACTS_DIR / f"{new_id}.json", {"id": new_id, "retry": retry_to, "commands": []})

    dump(DATA_DIR / "scenes.json", SCENES)
    dump(DATA_DIR / "characters.json", CHARACTERS)
    dump(DATA_DIR / "endings.json", ENDINGS)

    order = [ID[k] for k in [
        "d1_morning", "d1_m_dock", "d1_m_butt", "d1_m_rest", "d1_noon",
        "d1_n_story", "d1_n_beg", "d1_n_errand", "d1_dusk", "d1_d_granny",
        "d1_d_trash", "d1_d_sleep", "d1_night", "fail_d1",
        "d2_morning", "d2_m_pawn", "d2_m_dock", "d2_m_veg", "d2_noon",
        "d2_n_share", "d2_n_paper", "d2_n_smell", "d2_dusk", "d2_d_butcher",
        "d2_d_butt", "d2_d_sleep", "d2_night", "fail_d2",
        "d3_morning",
    ]]
    dump(CHAPTER_DIR / "chapters.json", {
        "chapters": [{"id": "chapter01", "name": "第一章 · 三天", "entry": "act_01_01", "acts": order}]
    })


if __name__ == "__main__":
    main()
