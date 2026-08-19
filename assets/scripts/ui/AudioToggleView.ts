import { Color, EventTouch, Graphics, Node, SpriteFrame, UITransform } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { AudioManager } from '../core/AudioManager';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';

const S = ScreenAdapter.uiScale();
const BTN_SIZE = Math.round(42 * S);
const MARGIN = Math.round(12 * S);
/** 主界面模式: 贴 HUD 栏下方, 与场景标签同一水平带 */
const BTN_SIZE_HUD = Math.round(34 * S);
// 与 SceneView 场景标签的排版常量保持一致, 保证左右同一水平线
const TAG_FONT = Math.round(15 * S);
const TAG_PAD_V = Math.round(6 * S);
const TAG_GAP_BELOW_BAR = Math.round(10 * S);
const TAG_MARGIN = Math.round(16 * S);
/** 图标以 76 单位宽绘制, 换算到实际按钮尺寸 */
const GLYPH_W = 76;

export interface AudioToggleOptions {
    /** true = 主界面: HUD 栏下方右侧, 与场景标签同高;缺省 = 屏幕右上角落 */
    belowHud?: boolean;
}

/** BGM 开关: 喇叭图标 + 声波/斜杠两态, 点击切换并持久化 */
export class AudioToggleView {
    readonly root: Node;
    private g: Graphics;
    private muted: boolean;
    private btnSize: number;

    constructor(parent: Node, _white: SpriteFrame, opts?: AudioToggleOptions) {
        this.muted = AudioManager.isMuted;
        const layout = ScreenAdapter.getLayout();
        let x: number;
        let y: number;
        if (opts?.belowHud) {
            this.btnSize = BTN_SIZE_HUD;
            const tagH = TAG_FONT + TAG_PAD_V * 2;
            x = layout.safeRight - TAG_MARGIN - BTN_SIZE_HUD / 2;
            y = layout.safeTop - Math.round(GameConfig.HUD_BAR_BASE * S) - TAG_GAP_BELOW_BAR - tagH / 2;
        } else {
            this.btnSize = BTN_SIZE;
            x = layout.safeRight - MARGIN - BTN_SIZE / 2;
            y = layout.safeTop - MARGIN - BTN_SIZE / 2;
        }
        this.root = NodeFactory.createNode('AudioToggleView', parent);
        this.root.getComponent(UITransform)!.setContentSize(this.btnSize, this.btnSize);
        this.root.setPosition(x, y);
        this.g = this.root.addComponent(Graphics);
        this.redraw();

        this.root.on(Node.EventType.TOUCH_START, () => this.root.setScale(0.92, 0.92, 1));
        this.root.on(Node.EventType.TOUCH_CANCEL, () => this.root.setScale(1, 1, 1));
        this.root.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            event.propagationStopped = true;
            this.root.setScale(1, 1, 1);
            this.muted = !this.muted;
            AudioManager.setMuted(this.muted);
            this.redraw();
        });
    }

    private redraw(): void {
        const g = this.g;
        const s = this.btnSize / GLYPH_W;
        g.clear();
        // 半透明墨色圆底, 保证在浅色海报上也可辨识
        g.fillColor = new Color(24, 18, 12, 150);
        g.circle(0, 0, this.btnSize / 2);
        g.fill();

        // 喇叭主体: 矩形音腔 + 梯形喇叭口
        g.fillColor = GameConfig.COLOR_PAPER;
        g.moveTo(-22 * s, -9 * s);
        g.lineTo(-9 * s, -9 * s);
        g.lineTo(6 * s, -20 * s);
        g.lineTo(6 * s, 20 * s);
        g.lineTo(-9 * s, 9 * s);
        g.lineTo(-22 * s, 9 * s);
        g.close();
        g.fill();

        g.lineWidth = Math.max(3, Math.round(1.8 * S));
        g.strokeColor = GameConfig.COLOR_PAPER;
        if (this.muted) {
            // 静音态: 右侧叉形斜杠
            const x1 = 13 * s, x2 = 27 * s, y = 10 * s;
            g.moveTo(x1, -y);
            g.lineTo(x2, y);
            g.moveTo(x1, y);
            g.lineTo(x2, -y);
            g.stroke();
        } else {
            // 播放态: 两道声波折线
            g.moveTo(13 * s, -8 * s);
            g.lineTo(18 * s, 0);
            g.lineTo(13 * s, 8 * s);
            g.moveTo(22 * s, -13 * s);
            g.lineTo(29 * s, 0);
            g.lineTo(22 * s, 13 * s);
            g.stroke();
        }
    }
}
