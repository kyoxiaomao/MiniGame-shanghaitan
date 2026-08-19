import { Color, EventTouch, HorizontalTextAlignment, Label, Node, SpriteFrame, UITransform, VerticalTextAlignment } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { ChoiceOption, ChoiceUi } from '../story/StoryContext';

const S = ScreenAdapter.uiScale();
const BTN_FONT = Math.round(16 * S);
const PROMPT_FONT = Math.round(15 * S);
const BTN_H = Math.round(46 * S);
const PREFIX = ['甲', '乙', '丙'];

export class ChoicePanel implements ChoiceUi {
    readonly root: Node;
    private white: SpriteFrame;
    private card: Node;
    private cardWidth: number;

    constructor(parent: Node, white: SpriteFrame) {
        this.white = white;
        const parentSize = parent.getComponent(UITransform)?.contentSize;
        this.cardWidth = Math.min(Math.round(340 * S), Math.round((parentSize?.width ?? GameConfig.DESIGN_WIDTH) * 0.86));
        this.root = NodeFactory.createNode('ChoicePanel', parent);
        this.card = NodeFactory.createNode('card', this.root);
        this.card.setPosition(0, 0);
        this.hide();
    }

    show(prompt: string, options: ChoiceOption[], onPick: (jump: string) => void): void {
        this.card.removeAllChildren();
        this.card.active = true;
        this.root.active = true;

        const gap = Math.round(10 * S);
        const padTop = Math.round(18 * S);
        const promptH = Math.round(28 * S);
        const btnCount = options.length;
        const cardH = padTop + promptH + Math.round(12 * S) + btnCount * BTN_H + (btnCount - 1) * gap + Math.round(16 * S);
        this.card.getComponent(UITransform)!.setContentSize(this.cardWidth, cardH);

        // 分层玻璃:底板低透明度透出立绘;提问与按钮各自带实底,不随底板变虚
        NodeFactory.createBlock(
            { name: 'bg', parent: this.card, size: [this.cardWidth, cardH], pos: [0, 0], color: new Color(238, 232, 218, 255), opacity: 92 },
            this.white
        );
        NodeFactory.createBlock(
            { name: 'glassSheen', parent: this.card, size: [this.cardWidth - Math.round(12 * S), cardH - Math.round(12 * S)], pos: [0, 0], color: new Color(255, 255, 255, 255), opacity: 34 },
            this.white
        );
        NodeFactory.createBlock(
            { name: 'border', parent: this.card, size: [this.cardWidth + 8, cardH + 8], pos: [0, 0], color: GameConfig.COLOR_INK, opacity: 95 },
            this.white
        ).setSiblingIndex(0);

        // 提问标题:实底墨色徽章条,压在玻璃底板之上,字用纸色实心
        const chipW = this.cardWidth - Math.round(56 * S);
        NodeFactory.createBlock(
            { name: 'promptChip', parent: this.card, size: [chipW, promptH], pos: [0, cardH / 2 - padTop - promptH / 2], color: GameConfig.COLOR_INK },
            this.white
        );
        NodeFactory.createLabel(
            {
                name: 'prompt',
                parent: this.card,
                size: [chipW - Math.round(12 * S), promptH],
                pos: [0, cardH / 2 - padTop - promptH / 2],
                text: prompt,
                fontSize: PROMPT_FONT,
                bold: true,
                color: GameConfig.COLOR_PAPER,
                align: HorizontalTextAlignment.CENTER,
                valign: VerticalTextAlignment.CENTER,
                lineHeight: promptH,
            }
        );

        let y = cardH / 2 - padTop - promptH - Math.round(12 * S) - BTN_H / 2;
        options.forEach((opt, i) => {
            const btn = this.buildButton(opt, i, y);
            btn.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
                event.propagationStopped = true;
                this.hide();
                onPick(opt.jump);
            });
            y -= BTN_H + gap;
        });
    }

    hide(): void {
        this.card.active = false;
        this.root.active = false;
    }

    private buildButton(opt: ChoiceOption, index: number, y: number): Node {
        const btn = NodeFactory.createNode(`btn_${index}`, this.card);
        btn.setPosition(0, y);
        btn.getComponent(UITransform)!.setContentSize(this.cardWidth - Math.round(32 * S), BTN_H);
        // 按钮独立实底层:不受玻璃底板透明度影响,文字对比充足
        NodeFactory.createBlock(
            { name: 'frame', parent: btn, size: [this.cardWidth - Math.round(32 * S) + 4, BTN_H + 4], pos: [0, 0], color: GameConfig.COLOR_INK },
            this.white
        ).setSiblingIndex(0);
        NodeFactory.createBlock(
            { name: 'bg', parent: btn, size: [this.cardWidth - Math.round(32 * S), BTN_H], pos: [0, 0], color: new Color(233, 220, 192, 255) },
            this.white
        );
        NodeFactory.createLabel(
            {
                name: 'text',
                parent: btn,
                size: [this.cardWidth - Math.round(64 * S), BTN_H],
                pos: [0, 0],
                text: `「${PREFIX[index] ?? ''}」 ${opt.text}`,
                fontSize: BTN_FONT,
                color: GameConfig.COLOR_INK,
                bold: true,
                align: HorizontalTextAlignment.CENTER,
                valign: VerticalTextAlignment.CENTER,
                lineHeight: BTN_H,
            }
        );
        return btn;
    }
}
