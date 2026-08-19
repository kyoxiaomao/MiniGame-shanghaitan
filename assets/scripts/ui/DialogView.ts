import { Color, HorizontalTextAlignment, Label, Node, SpriteFrame, UIOpacity, UITransform, VerticalTextAlignment } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { UiText } from '../config/UiText';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { DialogUi } from '../story/StoryContext';

const S = ScreenAdapter.uiScale();
const PANEL_H = Math.round(158 * S);
const TEXT_FONT = Math.round(20 * S);
const SPEAKER_FONT = Math.round(15 * S);
const CURSOR_FONT = Math.round(13 * S);

export class DialogView implements DialogUi {
    readonly root: Node;
    private white: SpriteFrame;
    private speakerLabel: Label;
    private speakerBg: Node;
    private textLabel: Label;
    private cursorLabel: Label;
    private typingFlag = false;
    private fullText = '';
    private charIndex = 0;
    private timer = 0;

    constructor(parent: Node, white: SpriteFrame) {
        this.white = white;
        const parentSize = parent.getComponent(UITransform)?.contentSize;
        const halfH = (parentSize?.height ?? GameConfig.DESIGN_HEIGHT) / 2;
        // 铺满整个可视宽度(与场景背景同宽),不再被 safeRoot 的内容宽约束
        const layout = ScreenAdapter.getLayout();
        const panelW = layout.visibleWidth;
        const textW = panelW - Math.round(32 * S * 2);

        this.root = NodeFactory.createNode('DialogView', parent);
        this.root.setPosition(-layout.safeCenterX, -halfH + PANEL_H / 2);
        this.root.getComponent(UITransform)!.setContentSize(panelW, PANEL_H);

        const panel = NodeFactory.createBlock(
            {
                name: 'panel',
                parent: this.root,
                size: [panelW, PANEL_H],
                pos: [0, 0],
                color: GameConfig.COLOR_PAPER,
                opacity: 247,
            },
            white
        );

        const topLine = NodeFactory.createBlock(
            {
                name: 'topLine',
                parent: this.root,
                size: [panelW, 3],
                pos: [0, PANEL_H / 2 - 1.5],
                color: GameConfig.COLOR_INK,
                opacity: 128,
            },
            white
        );
        const topLine2 = NodeFactory.createBlock(
            {
                name: 'topLine2',
                parent: this.root,
                size: [panelW, 2],
                pos: [0, PANEL_H / 2 - 8],
                color: GameConfig.COLOR_INK,
                opacity: 96,
            },
            white
        );

        this.speakerBg = NodeFactory.createNode('speakerBox', this.root);
        this.speakerBg.setPosition(-panelW / 2 + Math.round(16 * S) + 60, PANEL_H / 2 - Math.round(14 * S) - 14);
        this.speakerBg.getComponent(UITransform)!.setContentSize(120, Math.round(26 * S));
        NodeFactory.createBlock(
            { name: 'bg', parent: this.speakerBg, size: [120, Math.round(26 * S)], pos: [0, 0], color: GameConfig.COLOR_PAPER },
            white
        );
        this.speakerLabel = NodeFactory.createLabel(
            {
                name: 'speaker',
                parent: this.speakerBg,
                size: [112, Math.round(24 * S)],
                pos: [0, 0],
                text: '',
                fontSize: SPEAKER_FONT,
                bold: true,
                align: HorizontalTextAlignment.CENTER,
                valign: VerticalTextAlignment.CENTER,
                lineHeight: Math.round(24 * S),
            }
        ).getComponent(Label)!;

        this.textLabel = NodeFactory.createLabel(
            {
                name: 'text',
                parent: this.root,
                size: [textW, Math.round(84 * S)],
                pos: [0, 12],
                text: '',
                fontSize: TEXT_FONT,
                valign: VerticalTextAlignment.CENTER,
            }
        ).getComponent(Label)!;

        this.cursorLabel = NodeFactory.createLabel(
            {
                name: 'cursor',
                parent: this.root,
                size: [160, CURSOR_FONT + 6],
                pos: [panelW / 2 - Math.round(14 * S) - 80, -PANEL_H / 2 + Math.round(8 * S) + 12],
                text: UiText.CLICK_CONTINUE,
                fontSize: CURSOR_FONT,
                color: GameConfig.COLOR_INK_SOFT,
                align: HorizontalTextAlignment.RIGHT,
                valign: VerticalTextAlignment.CENTER,
                lineHeight: CURSOR_FONT + 6,
            }
        ).getComponent(Label)!;
        NodeFactory.opacity(this.cursorLabel.node).opacity = 0;
    }

    get typing(): boolean {
        return this.typingFlag;
    }

    show(speaker: string, text: string, sys: boolean): void {
        this.speakerLabel.string = speaker;
        this.speakerLabel.color = sys ? GameConfig.COLOR_SEAL : speaker === '旁白' ? GameConfig.COLOR_INK_SOFT : GameConfig.COLOR_INK;
        this.textLabel.color = sys ? GameConfig.COLOR_SEAL : speaker === '旁白' ? GameConfig.COLOR_INK_SOFT : GameConfig.COLOR_INK;

        this.fullText = text;
        this.charIndex = 0;
        this.textLabel.string = '';
        this.typingFlag = true;
        NodeFactory.opacity(this.cursorLabel.node).opacity = 0;
        this.timer = 0;
    }

    finishTyping(): void {
        this.typingFlag = false;
        this.textLabel.string = this.fullText;
        NodeFactory.opacity(this.cursorLabel.node).opacity = 255;
    }

    /** 由 GameApp 每帧驱动,替代 setInterval */
    tick(dt: number): void {
        if (!this.typingFlag) return;
        this.timer += dt;
        const step = GameConfig.TYPE_INTERVAL;
        while (this.timer >= step && this.typingFlag) {
            this.timer -= step;
            this.charIndex++;
            this.textLabel.string = this.fullText.slice(0, this.charIndex);
            if (this.charIndex >= this.fullText.length) {
                this.finishTyping();
            }
        }
    }
}
