# Cocos 工程「上海滩流浪记」交付说明

HTML demo 已完整复刻到本工程(Cocos Creator 3.8.8),按项目规则实现:数据与逻辑分离、命令模式指令系统、单一主场景、平台隔离、GameState 状态收口、自动存档。

## 一、首次运行(5 步,约 3 分钟)

1. **用 Cocos Creator 3.8.8 打开本工程**
   首次打开会自动导入全部资源的 .meta,等待资源管理器刷新完成。
2. **挂入口组件**(2 次拖拽)
   - 打开 `assets/scenes/Load.scene` → 层级管理器选中 **Canvas** → 属性检查器 **添加组件 → 自定义脚本 → LoadApp**
   - 打开 `assets/scenes/Main.scene` → 同样给 **Canvas** 添加 **GameApp**
   > 其余 UI 全部由 GameApp 代码构建,场景里不需要任何别的节点。
3. **设置启动场景**
   菜单 项目 → 项目设置 → 项目数据 → **起始场景** 选 `Load`。
4. **确认 Bundle**
   资源管理器选中 `assets/bundles/chapter01`,属性检查器应显示 已勾选 Bundle(名称 chapter01)。`chapter01.meta` 已预写该配置,正常无需改动。
5. **运行**
   点击编辑器顶部的 **预览** 按钮浏览器运行;或菜单 构建发布 → Web Mobile。
   有历史存档时 Load 页出现「继续流浪」;首次为「开始新游戏」。

## 二、玩法验证三条路线

| 路线 | 走法 | 结果 |
|---|---|---|
| 好结局 | D1 挤听说书(knowJob)→ 暮 帮阿婆提篮(kind)或 D2 分馒头(kind2)→ 保证第 3 天晨 ≥3 馒头 | 学徒石头(王老板立绘) |
| 失败 | 每天躺平不攒食物 → 夜里扣 3 见底 | 饿晕街头 → 馒头恢复 2,当天清晨重来 |
| 普通结局 | 只攒馒头不做善事,food ≥5 | 闯闸北 |
| 续章结局 | food 3~4 且无善举 | 太阳照常升起 |

重点观察:背景全屏 + 底部纸色渐变、夜时辰压暗、立绘下半身被对话框遮挡、选项居中、打字机、夜晚结算算式、Toast、自动存档后「继续流浪」。

## 三、目录速查

```
assets/
├── scenes/            Load.scene(入口,挂 LoadApp) / Main.scene(挂 GameApp)
├── scripts/
│   ├── LoadApp.ts     加载页:预载 chapter01 + 继续/新游戏
│   ├── GameApp.ts     主场景:构建全部 UI + 组装 StoryContext + 启动引擎
│   ├── config/        GameConfig / EventName / UiText / StoryCommandType / Entry
│   ├── core/          EventBus / StorageManager / AudioManager
│   ├── platform/      PlatformAdapter(wx 隔离) / LifecycleBridge
│   ├── story/         StoryEngine / ActManager / EndingResolver / GameState / StoryContext
│   │   └── commands/  10 个指令类(命令模式)+ CommandRegistry
│   ├── ui/            SceneView / DialogView / ChoicePanel / HudView / ToastView / OverlayView / DebugPanel
│   ├── actors/        ActorView(立绘)
│   └── utils/         NodeFactory
├── bundles/chapter01/ bg/(10 场景+渐变) char/(9 立绘) acts/(29 幕 JSON) —— 已配置为 Bundle
├── resources/         data/(scenes/characters/endings) ui/white.png —— 全局动态资源
└── data/              chapters.json(章节索引,校验用)
tools/                 生成与校验脚本(gen_act_data / validate_data 等,不参与构建)
```

## 四、改剧情 = 改数据,不改代码

- 幕数据:`bundles/chapter01/acts/act_章节_序号.json`,字段参考规则 4.1
- 结局条件:`resources/data/endings.json`(allFlags / kindnessMin / foodMin)
- 场景与角色显示名:`resources/data/scenes.json` / `characters.json`
- 改完运行 `python tools/validate_data.py` 校验跳转完整性

## 五、微信小游戏构建要点

1. 构建发布 → 平台选 **微信小游戏**,填写 AppID(或用测试号)
2. chapter01 Bundle 已配置;构建后它成为**分包**,主包只含脚本(远小于 4MB)
3. 远期:图片压缩/CDN 在真机验证阶段做(当前总量约 13MB,分包上限 20MB 内)
4. wx.* 全部经 `PlatformAdapter` 隔离,Web 预览可直接运行

## 六、启动日志与故障排除

### 启动日志(排查首选)

浏览器预览按 **F12** 打开控制台,启动过程会分步输出:
- `[LoadApp] 场景启动, 开始加载资源` → `通用 UI 贴图 OK` → `chapter01 Bundle OK` → `数据表 OK` → `结局表 OK` → `就绪, 等待玩家点击`
- `[GameApp] 主场景启动, 模式 = new/continue` → `UI 构建完成` → `剧情引擎已启动`

哪一步之后不再输出,问题就在哪一步。加载失败时**屏幕上也会直接显示红字原因**(不再只是黑屏)。

> 本次已修复的坑:手写 scene 的 `_scene` 字段名错误导致场景加载失败卡 logo;`chapter01.meta` 的 `compressionType` 应为平台对象而非字符串导致编辑器 `Migrate error` + `Cannot read properties of undefined (reading 'android')`。两处均已按官方模板格式重写。

| 现象 | 处理 |
|---|---|
| 编辑器仍报 chapter01 迁移错误 | 关闭编辑器,删除项目下 `temp/` 文件夹(自动重建),重开;若仍报错则删除 `assets/bundles/chapter01.meta`,在编辑器中选中该目录,属性检查器手动勾选 **配置为 Bundle**(名称 chapter01) |
| 预览卡在 Cocos logo | F12 看报错;多为场景未挂组件或起始场景未设置,见下 |
| 场景打开白屏/报错 | 编辑器新建 2D 场景替代:新建场景后把 Canvas 的设计分辨率设 720×1280(fitWidth+fitHeight),再挂 LoadApp/GameApp 即可,场景里其余什么都不用加 |
| 屏幕红字"Bundle 加载失败" | 编辑器中选中 `assets/bundles/chapter01`,属性检查器勾选 **配置为 Bundle**,名称填 chapter01,保存后重新预览 |
| Load 页停在加载文字 | 同上 Bundle 未配置;或看 F12 具体报错 |
| 立绘不显示 | 确认 `bundles/chapter01/char/` 下 9 张 char_*.png 已导入(图标非白块) |
| 改了数据不生效 | 预览页强制刷新;幕 JSON 有缓存时点编辑器 资源 → 重新导入 |

## 七、与 HTML demo 的差异说明

- 打字机速度/渐变比例等数值集中在 `GameConfig`,可在编辑器外直接改常量
- auto/skip 推进模式:接口已留(ICommand.skip),本期未实现 UI
- BGM:AudioManager 占位,无音频资源
- demo 右侧"引擎日志"面板:`GameConfig.SHOW_DEBUG_PANEL = true` 开启
