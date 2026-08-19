import { Color, EventTouch, HorizontalTextAlignment, JsonAsset, Label, Node, Overflow, Sprite, SpriteFrame, UITransform, VerticalTextAlignment, _decorator, Component, director, profiler, resources } from 'cc';
import { GameConfig } from './config/GameConfig';
import { Entry } from './config/Entry';
import { UiText } from './config/UiText';
import { NodeFactory } from './utils/NodeFactory';
import { ScreenAdapter, ScreenLayout } from './utils/ScreenAdapter';
import { StorageManager } from './core/StorageManager';
import { AudioManager } from './core/AudioManager';
import { LifecycleBridge } from './platform/LifecycleBridge';
import { AudioToggleView } from './ui/AudioToggleView';
import { ActManager } from './story/ActManager';
import { EndingResolver } from './story/EndingResolver';

const { ccclass } = _decorator;

const TAG = '[LoadApp]';
const BTN_W_RATIO = 0.68;
const BTN_W_MAX = 520;
const BTN_H_RATIO = 0.24;
const BTN_FONT_RATIO = 0.4;
const BTN_GAP_RATIO = 0.3;
const BTN_GROUP_Y_RATIO = 0.06;
const BTN_BORDER = 3;
const TITLE_FONT = 92;
const TITLE_H = 130;
const TITLE_TOP_GAP = 550;
const SUB_GAP = 132;
const SUB_FONT = 32;
const STATUS_BOTTOM_GAP = 80;
const SEAL_DARK = new Color(124, 42, 31, 255);
const PAPER_OUTLINE = new Color(244, 234, 212, 230);

@ccclass('LoadApp')
export class LoadApp extends Component {
    private statusLabel!: Label;
    private safeRoot!: Node;
    private layout!: ScreenLayout;

    async start() {
        profiler.isShowingStats() && profiler.hideStats();
        console.log(TAG, '场景启动, 开始加载资源');
        LifecycleBridge.init();
        AudioManager.init();
        AudioManager.playBgm(GameConfig.TITLE_BGM);
        try {
            const white = await this.loadWhite();
            this.log('通用 UI 贴图 OK');
            this.buildUi(white);

            await ActManager.loadBundle();
            this.log('chapter01 Bundle OK');
            await this.loadDataTable('data/scenes');
            this.log('场景表 OK');
            await this.loadDataTable('data/characters');
            this.log('角色表 OK');
            await EndingResolver.load();
            this.log('结局表 OK');

            this.statusLabel.string = '';
            this.showEntryButtons(white);
            this.log('就绪, 等待玩家点击');
        } catch (e) {
            this.fail(e);
        }
    }

    private log(msg: string): void {
        console.log(TAG, msg);
        if (this.statusLabel) {
            this.statusLabel.string = msg;
        }
    }

    private fail(e: unknown): void {
        const text = String(e);
        console.error(TAG, e);
        if (!this.statusLabel) {
            this.statusLabel = NodeFactory.createLabel(
                {
                    name: 'status',
                    parent: this.node,
                    size: [640, 120],
                    pos: [0, 0],
                    text: '',
                    fontSize: 24,
                    color: new Color(220, 80, 60, 255),
                    align: HorizontalTextAlignment.CENTER,
                }
            ).getComponent(Label)!;
            this.statusLabel.overflow = Overflow.SHRINK;
        }
        if (/bundle|chapter01/i.test(text)) {
            this.statusLabel.string = 'Bundle 加载失败: 请在编辑器选中 assets/bundles/chapter01, 勾选"配置为 Bundle"';
        } else {
            this.statusLabel.string = '加载失败: ' + text.slice(0, 80);
        }
    }

    private buildUi(white: SpriteFrame): void {
        const canvas = this.node;
        const layout = ScreenAdapter.getLayout();
        NodeFactory.createBlock(
            { name: 'bg', parent: canvas, size: [layout.visibleWidth, layout.visibleHeight], pos: [0, 0], color: new Color(20, 16, 11, 255) },
            white
        );
        this.loadTitleBg(canvas, layout.visibleWidth, layout.visibleHeight);
        this.safeRoot = NodeFactory.createNode('safeRoot', canvas);
        ScreenAdapter.applySafeRoot(this.safeRoot);
        this.layout = layout;

        const topRel = layout.safeTop - layout.safeCenterY;
        const titleY = topRel - TITLE_TOP_GAP;
        const subY = titleY - SUB_GAP;

        const title = NodeFactory.createLabel(
            { name: 'title', parent: this.safeRoot, size: [680, TITLE_H], pos: [0, titleY], text: '上海滩流浪记', fontSize: TITLE_FONT, bold: true, color: GameConfig.COLOR_INK, align: HorizontalTextAlignment.CENTER, lineHeight: Math.round(TITLE_FONT * 1.25) },
            white
        ).getComponent(Label)!;
        title.enableOutline = true;
        title.outlineColor = PAPER_OUTLINE;
        title.outlineWidth = 3;

        const sub = NodeFactory.createLabel(
            { name: 'sub', parent: this.safeRoot, size: [640, 52], pos: [0, subY], text: UiText.LOAD_SUBTITLE, fontSize: SUB_FONT, color: GameConfig.COLOR_SEAL, align: HorizontalTextAlignment.CENTER, lineHeight: Math.round(SUB_FONT * 1.25) },
            white
        ).getComponent(Label)!;
        sub.enableOutline = true;
        sub.outlineColor = PAPER_OUTLINE;
        sub.outlineWidth = 2;
        this.addFlankingLines(white, subY);

        this.statusLabel = NodeFactory.createLabel(
            { name: 'status', parent: this.safeRoot, size: [640, 50], pos: [0, -(layout.safeHeight / 2) + STATUS_BOTTOM_GAP], text: UiText.LOAD_LOADING.replace('{n}', '0'), fontSize: 22, color: GameConfig.COLOR_INK_SOFT, align: HorizontalTextAlignment.CENTER },
            white
        ).getComponent(Label)!;
        this.statusLabel.overflow = Overflow.SHRINK;

        // 右上角 BGM 开关: 挂 Canvas 以贴合真实屏幕角落, 最后创建保持在最顶层
        new AudioToggleView(this.node, white);
    }

    /** 副标题两侧的装饰细线,复古海报式排版 */
    private addFlankingLines(white: SpriteFrame, y: number): void {
        for (const sx of [-1, 1]) {
            NodeFactory.createBlock(
                { name: 'subLine', parent: this.safeRoot, size: [96, 2], pos: [sx * 288, y], color: GameConfig.COLOR_SEAL, opacity: 200 },
                white
            );
        }
    }

    /** 加载标题静态背景图,按 cover 比例铺满可视区 */
    private loadTitleBg(parent: Node, vw: number, vh: number): void {
        const node = NodeFactory.createNode('titleBg', parent);
        node.getComponent(UITransform)!.setContentSize(vw, vh);
        const sp = node.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.type = Sprite.Type.SIMPLE;
        resources.load('ui/load_bg/spriteFrame', SpriteFrame, (err, sf) => {
            if (err || !sf) {
                console.warn(TAG, '标题背景加载失败, 使用纯色兜底', err);
                node.destroy();
                return;
            }
            const scale = Math.max(vw / sf.width, vh / sf.height);
            node.getComponent(UITransform)!.setContentSize(sf.width * scale, sf.height * scale);
            sp.spriteFrame = sf;
        });
    }

    private showEntryButtons(white: SpriteFrame): void {
        const save = StorageManager.loadAuto();
        console.log(TAG, '自动存档:', save ? `${save.actId}@${save.cmdIndex}` : '无');

        const btnW = Math.min(Math.round(this.layout.safeWidth * BTN_W_RATIO), BTN_W_MAX);
        const btnH = Math.round(btnW * BTN_H_RATIO);
        const font = Math.round(btnH * BTN_FONT_RATIO);
        const gap = Math.round(btnH * BTN_GAP_RATIO);
        const groupY = -Math.round(this.layout.safeHeight * BTN_GROUP_Y_RATIO);
        console.log(TAG, `按钮自适应: safe=${this.layout.safeWidth}x${this.layout.safeHeight}, btn=${btnW}x${btnH}, font=${font}`);

        if (save) {
            const offset = (btnH + gap) / 2;
            this.addButton(white, UiText.LOAD_CONTINUE, btnW, btnH, font, groupY + offset, true, () => this.enter('continue'));
            this.addButton(white, UiText.LOAD_NEW_GAME, btnW, btnH, font, groupY - offset, false, () => {
                StorageManager.clearAuto();
                this.enter('new');
            });
        } else {
            this.addButton(white, UiText.LOAD_NEW_GAME, btnW, btnH, font, groupY, true, () => this.enter('new'));
        }
    }

    private addButton(white: SpriteFrame, text: string, w: number, h: number, font: number, y: number, primary: boolean, onClick: () => void): void {
        const btn = NodeFactory.createNode('btn', this.safeRoot ?? this.node);
        btn.setPosition(0, y);
        btn.getComponent(UITransform)!.setContentSize(w, h);
        NodeFactory.createBlock(
            { name: 'border', parent: btn, size: [w, h], pos: [0, 0], color: primary ? SEAL_DARK : GameConfig.COLOR_GOLD },
            white
        );
        NodeFactory.createBlock(
            { name: 'bg', parent: btn, size: [w - BTN_BORDER * 2, h - BTN_BORDER * 2], pos: [0, 0], color: primary ? GameConfig.COLOR_SEAL : GameConfig.COLOR_INK },
            white
        );
        NodeFactory.createLabel(
            { name: 'text', parent: btn, size: [w - 24, h], pos: [0, 0], text, fontSize: font, bold: true, color: GameConfig.COLOR_PAPER, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: h },
            white
        );
        btn.on(Node.EventType.TOUCH_START, () => btn.setScale(0.95, 0.95, 1));
        btn.on(Node.EventType.TOUCH_CANCEL, () => btn.setScale(1, 1, 1));
        btn.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            event.propagationStopped = true;
            btn.setScale(1, 1, 1);
            onClick();
        });
    }

    private enter(mode: 'new' | 'continue'): void {
        console.log(TAG, '进入 Main, 模式 =', mode);
        AudioManager.stopBgm();
        Entry.payload = { mode };
        director.loadScene('Main');
    }

    private loadWhite(): Promise<SpriteFrame> {
        return new Promise((resolve, reject) => {
            resources.load('ui/white/spriteFrame', SpriteFrame, (err, sf) => {
                if (err || !sf) reject(err);
                else resolve(sf);
            });
        });
    }

    private loadDataTable(path: string): Promise<Record<string, string>> {
        return new Promise((resolve, reject) => {
            resources.load(path, JsonAsset, (err, asset) => {
                if (err || !asset) reject(err);
                else resolve(asset.json as Record<string, string>);
            });
        });
    }
}
