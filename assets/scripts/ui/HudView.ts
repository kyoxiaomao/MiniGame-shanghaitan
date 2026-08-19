import { Color, HorizontalTextAlignment, Label, Node, Sprite, SpriteFrame, UITransform, VerticalTextAlignment } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { UiText } from '../config/UiText';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { HudUi } from '../story/StoryContext';
import { gameState } from '../story/GameState';

const S = ScreenAdapter.uiScale();
const BAR_H = Math.round(GameConfig.HUD_BAR_BASE * S);
const FONT = Math.round(23 * S);
const BADGE_W = Math.round(100 * S);
const NUM_W = Math.round(66 * S);
const PAD_X = Math.round(14 * S);
const GROUP_GAP = Math.round(10 * S);
const NUM_GAP = Math.round(8 * S);
const DOT_BASE = Math.round(14 * S);
const DOT_GAP_BASE = Math.round(4 * S);
const CELL_W_BASE = Math.round(36 * S);
const CELL_GAP_BASE = Math.round(4 * S);
const DOT_PAD = 2;
const DOT_MIN = 8;
const CELL_MIN = 20;
const GAP_MIN = 2;
const CELL_COUNT = UiText.PERIOD_LABELS.length;

export class HudView implements HudUi {
    readonly root: Node;
    private white: SpriteFrame;
    private dayLabel: Label;
    private periodNodes: Node[] = [];
    private periodLabels: Label[] = [];
    private dotFills: Node[] = [];
    private foodNumLabel: Label;

    constructor(parent: Node, white: SpriteFrame) {
        this.white = white;
        const parentSize = parent.getComponent(UITransform)?.contentSize;
        const halfH = (parentSize?.height ?? GameConfig.DESIGN_HEIGHT) / 2;
        // 背景条铺满可视宽度(与场景背景同宽);内容锚定安全区左右缘:
        // 手机上刘海不遮挡,宽屏预览不再挤在 720 内
        const layout = ScreenAdapter.getLayout();
        const left = layout.safeLeft;
        const right = layout.safeRight;

        this.root = NodeFactory.createNode('HudView', parent);
        this.root.setPosition(-layout.safeCenterX, halfH - BAR_H / 2);
        this.root.getComponent(UITransform)!.setContentSize(layout.visibleWidth, BAR_H);

        NodeFactory.createBlock(
            { name: 'bar', parent: this.root, size: [layout.visibleWidth, BAR_H], pos: [0, 0], color: new Color(233, 220, 192, 235) },
            white
        );

        this.buildBadge(left + PAD_X + BADGE_W / 2, white);

        // 空间不足时等比缩小点阵与时辰格,但永远完整显示,不降级为纯数字
        const zoneL = left + PAD_X + BADGE_W + GROUP_GAP;
        const dotsNat = gameState.foodMax * (DOT_BASE + DOT_GAP_BASE) - DOT_GAP_BASE;
        const cellsNat = CELL_COUNT * CELL_W_BASE + (CELL_COUNT - 1) * CELL_GAP_BASE;
        const budget = right - PAD_X - NUM_W - NUM_GAP - GROUP_GAP - zoneL;
        const scale = Math.min(1, budget / (dotsNat + cellsNat));
        const dot = Math.max(DOT_MIN, Math.floor(DOT_BASE * scale));
        const dotGap = Math.max(GAP_MIN, Math.floor(DOT_GAP_BASE * scale));
        const cellW = Math.max(CELL_MIN, Math.floor(CELL_W_BASE * scale));
        const cellGap = Math.max(GAP_MIN, Math.floor(CELL_GAP_BASE * scale));
        const dotsTotal = gameState.foodMax * (dot + dotGap) - dotGap;
        const cellsTotal = CELL_COUNT * cellW + (CELL_COUNT - 1) * cellGap;

        // 馒头组:点阵紧贴数字成一个整体,右锚定;不再与数字隔开半条栏
        const dotsRight = right - PAD_X - NUM_W - NUM_GAP;
        for (let i = 0; i < gameState.foodMax; i++) {
            this.buildDot(dot, dotsRight - dotsTotal + dot / 2 + i * (dot + dotGap), white);
        }
        this.foodNumLabel = NodeFactory.createLabel(
            { name: 'foodNum', parent: this.root, size: [NUM_W, FONT + 6], pos: [right - PAD_X - NUM_W / 2, 0], text: '', fontSize: FONT, color: GameConfig.COLOR_INK_SOFT, align: HorizontalTextAlignment.RIGHT, valign: VerticalTextAlignment.CENTER, lineHeight: FONT + 6 }
        ).getComponent(Label)!;

        // 时辰格居中于徽章与馒头组之间
        const zoneR = dotsRight - dotsTotal - GROUP_GAP;
        const cellsStart = zoneL + Math.max(0, (zoneR - zoneL - cellsTotal) / 2);

        UiText.PERIOD_LABELS.forEach((p, i) => {
            const cell = NodeFactory.createNode(`period_${i}`, this.root);
            cell.setPosition(cellsStart + cellW / 2 + i * (cellW + cellGap), 0);
            cell.getComponent(UITransform)!.setContentSize(cellW, cellW);
            NodeFactory.createBlock({ name: 'bg', parent: cell, size: [cellW, cellW], pos: [0, 0], color: new Color(46, 36, 26, 30) }, white);
            const label = NodeFactory.createLabel(
                { name: 'text', parent: cell, size: [cellW, cellW], pos: [0, 0], text: p, fontSize: FONT, color: GameConfig.COLOR_INK_SOFT, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: cellW }
            ).getComponent(Label)!;
            this.periodNodes.push(cell);
            this.periodLabels.push(label);
        });

        this.refresh();
    }

    refresh(): void {
        this.dayLabel.string = UiText.DAY_BADGE.replace('{n}', String(gameState.day));

        UiText.PERIOD_LABELS.forEach((_, i) => {
            const isPast = i < gameState.period;
            const isNow = i === gameState.period;
            const cell = this.periodNodes[i];
            const sprite = cell.children[0]!.getComponent(Sprite)!;
            // 必须整体赋值触发渲染更新;color.set() 只改内部值不标脏,红色激活态曾因此从未生效
            if (isNow) {
                sprite.color = new Color(46, 36, 26, 255);
                this.periodLabels[i].color = new Color(255, 255, 255, 255);
            } else if (isPast) {
                sprite.color = new Color(46, 36, 26, 40);
                this.periodLabels[i].color = GameConfig.COLOR_INK_SOFT;
            } else {
                sprite.color = new Color(46, 36, 26, 18);
                this.periodLabels[i].color = GameConfig.COLOR_INK_SOFT;
            }
        });

        this.dotFills.forEach((fill, i) => {
            fill.active = i < gameState.food;
        });

        this.foodNumLabel.string = UiText.FOOD_NUM.replace('{n}', String(gameState.food)).replace('{max}', String(gameState.foodMax));
    }

    private buildBadge(x: number, white: SpriteFrame): void {
        const badge = NodeFactory.createNode('dayBadge', this.root);
        badge.setPosition(x, 0);
        badge.getComponent(UITransform)!.setContentSize(BADGE_W, BAR_H - Math.round(16 * S));
        NodeFactory.createBlock(
            { name: 'bg', parent: badge, size: [BADGE_W, BAR_H - Math.round(16 * S)], pos: [0, 0], color: GameConfig.COLOR_INK },
            white
        );
        this.dayLabel = NodeFactory.createLabel(
            { name: 'text', parent: badge, size: [BADGE_W - 8, BAR_H - Math.round(16 * S)], pos: [0, 0], text: '', fontSize: FONT, bold: true, color: GameConfig.COLOR_PAPER, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: BAR_H - Math.round(16 * S) }
        ).getComponent(Label)!;
    }

    /** 馒头点:墨色描边 + 内芯,模拟 demo 的 border 样式,浅色栏上依然清晰 */
    private buildDot(size: number, x: number, white: SpriteFrame): void {
        const border = NodeFactory.createBlock(
            { name: `dot_${this.dotFills.length}`, parent: this.root, size: [size, size], pos: [x, 0], color: GameConfig.COLOR_INK, opacity: 190 },
            white
        );
        const fill = NodeFactory.createBlock(
            { name: 'fill', parent: border, size: [size - DOT_PAD * 2, size - DOT_PAD * 2], pos: [0, 0], color: new Color(232, 213, 168, 255) },
            white
        );
        fill.active = false;
        this.dotFills.push(fill);
    }
}
