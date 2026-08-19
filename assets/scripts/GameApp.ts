import { AssetManager, Color, HorizontalTextAlignment, JsonAsset, Node, SpriteFrame, _decorator, assetManager, Component, profiler, resources } from 'cc';
import { GameConfig } from './config/GameConfig';
import { Entry } from './config/Entry';
import { LifecycleBridge } from './platform/LifecycleBridge';
import { NodeFactory } from './utils/NodeFactory';
import { ScreenAdapter } from './utils/ScreenAdapter';
import { ActManager } from './story/ActManager';
import { EndingResolver } from './story/EndingResolver';
import { StoryEngine } from './story/StoryEngine';
import { StoryContext, StoryUi } from './story/StoryContext';
import { gameState } from './story/GameState';
import { StorageManager } from './core/StorageManager';
import { AudioManager } from './core/AudioManager';
import { SceneView } from './ui/SceneView';
import { ActorView } from './actors/ActorView';
import { DialogView } from './ui/DialogView';
import { ChoicePanel } from './ui/ChoicePanel';
import { HudView } from './ui/HudView';
import { ToastView } from './ui/ToastView';
import { OverlayView } from './ui/OverlayView';
import { AudioToggleView } from './ui/AudioToggleView';
import { DebugPanel } from './ui/DebugPanel';

const { ccclass } = _decorator;

const TAG = '[GameApp]';

@ccclass('GameApp')
export class GameApp extends Component {
    private sceneView!: SceneView;
    private actorView!: ActorView;
    private dialogView!: DialogView;
    private choicePanel!: ChoicePanel;
    private hudView!: HudView;
    private toastView!: ToastView;
    private overlayView!: OverlayView;
    private engine!: StoryEngine;
    private awaitingChoice = false;

    async start() {
        profiler.isShowingStats() && profiler.hideStats();
        console.log(TAG, '主场景启动, 模式 =', Entry.payload?.mode ?? 'new');
        LifecycleBridge.init();
        AudioManager.init();

        try {
            const white = await this.loadWhite();
            console.log(TAG, '通用 UI 贴图 OK');
            await ActManager.loadBundle();
            console.log(TAG, 'chapter01 Bundle OK');
            const bundle = assetManager.bundles.get(GameConfig.CHAPTER_BUNDLE)!;
            const scenes = await this.loadDataTable('data/scenes');
            const chars = await this.loadDataTable('data/characters');
            console.log(TAG, '数据表 OK');
            await EndingResolver.load();
            console.log(TAG, '结局表 OK');

            this.buildUi(white, bundle, scenes, chars);
            console.log(TAG, 'UI 构建完成');

            this.engine = new StoryEngine(this.buildContext());
            this.node.on(Node.EventType.TOUCH_END, () => this.onTap());
            this.hudView.refresh();

            if (Entry.payload?.mode === 'continue') {
                this.restoreFromSave();
            } else {
                this.engine.startAct(GameConfig.ENTRY_ACT_ID);
            }
            console.log(TAG, '剧情引擎已启动');
        } catch (e) {
            console.error(TAG, e);
            this.showFatal(String(e));
        }
    }

    /** 致命错误:屏幕红字显示,浏览器控制台同步输出 */
    private showFatal(text: string): void {
        const hint = /bundle|chapter01/i.test(text)
            ? 'Bundle 加载失败: 请在编辑器选中 assets/bundles/chapter01, 勾选"配置为 Bundle"'
            : '启动失败: ' + text.slice(0, 120);
        const errNode = NodeFactory.createLabel(
            {
                name: 'fatalError',
                parent: this.node,
                size: [640, 300],
                pos: [0, 0],
                text: hint,
                fontSize: 26,
                color: new Color(220, 80, 60, 255),
                align: HorizontalTextAlignment.CENTER,
            }
        );
        NodeFactory.createBlock(
            { name: 'fatalBg', parent: errNode, size: [680, 340], pos: [0, 0], color: new Color(20, 16, 11, 235) },
            new SpriteFrame()
        ).setSiblingIndex(0);
    }

    update(dt: number) {
        this.dialogView?.tick(dt);
    }

    private buildUi(white: SpriteFrame, bundle: AssetManager.Bundle, scenes: Record<string, string>, chars: Record<string, string>): void {
        // 场景层最底:背景 < 立绘 < 渐变 < 场景标签 < 转场黑幕
        this.sceneView = new SceneView(this.node, bundle, white, scenes);
        this.actorView = new ActorView(this.sceneView.actorParent, bundle, chars);
        // 游戏 UI 压在场景之上;后创建的兄弟节点渲染在顶层,顺序不可调换
        const safeRoot = NodeFactory.createNode('safeRoot', this.node);
        ScreenAdapter.applySafeRoot(safeRoot);
        this.hudView = new HudView(safeRoot, white);
        this.dialogView = new DialogView(safeRoot, white);
        this.choicePanel = new ChoicePanel(safeRoot, white);
        this.toastView = new ToastView(safeRoot, white);
        // BGM 开关: HUD 栏下方右侧, 与左侧场景标签同一水平带
        new AudioToggleView(this.node, white, { belowHud: true });
        // 全屏浮层最顶:夜间结算 / 失败 / 结局
        this.overlayView = new OverlayView(this.node, white, bundle);
        if (GameConfig.SHOW_DEBUG_PANEL) {
            new DebugPanel(safeRoot, white);
        }
    }

    private buildContext(): StoryContext {
        const ui: StoryUi = {
            scene: this.sceneView,
            actor: this.actorView,
            dialog: this.dialogView,
            choice: {
                show: (prompt, options, onPick) => {
                    this.awaitingChoice = true;
                    this.choicePanel.show(prompt, options, jump => {
                        this.awaitingChoice = false;
                        onPick(jump);
                    });
                },
            },
            hud: this.hudView,
            toast: this.toastView,
            overlay: this.overlayView,
        };
        return {
            state: gameState,
            ui,
            command: { type: '' },
            actId: '',
            startAct: (actId, fromIndex) => {
                this.engine.startAct(actId, fromIndex);
            },
            advance: () => {
                this.engine.uiAdvance();
            },
            log: () => {
            },
        };
    }

    private onTap(): void {
        if (this.awaitingChoice || this.overlayView.isActive) return;
        this.engine.uiAdvance();
    }

    private restoreFromSave(): void {
        const save = StorageManager.loadAuto();
        if (!save) {
            this.engine.startAct(GameConfig.ENTRY_ACT_ID);
            return;
        }
        gameState.restore(save.gameState);
        if (save.bgRes) {
            this.sceneView.showBgInstant(save.bgRes, gameState.period === 3);
        }
        if (save.actorRes) {
            this.actorView.showInstant(save.actorRes);
        }
        this.hudView.refresh();
        this.engine.startAct(save.actId, save.cmdIndex, true);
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
