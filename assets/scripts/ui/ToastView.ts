import { Color, HorizontalTextAlignment, Label, Node, SpriteFrame, Tween, UITransform, tween, VerticalTextAlignment } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { ToastUi } from '../story/StoryContext';

const S = ScreenAdapter.uiScale();
const FONT = Math.round(14 * S);

export class ToastView implements ToastUi {
    readonly root: Node;
    private white: SpriteFrame;
    private topY: number;
    private toastWidth: number;

    constructor(parent: Node, white: SpriteFrame) {
        this.root = NodeFactory.createNode('ToastView', parent);
        this.white = white;
        const parentSize = parent.getComponent(UITransform)?.contentSize;
        const parentWidth = parentSize?.width ?? GameConfig.DESIGN_WIDTH;
        const parentHeight = parentSize?.height ?? GameConfig.DESIGN_HEIGHT;
        this.topY = parentHeight / 2 - Math.round(64 * S);
        this.toastWidth = Math.min(560, parentWidth - Math.round(24 * S));
    }

    show(text: string, good: boolean): void {
        const toast = NodeFactory.createNode('toast', this.root);
        toast.setPosition(0, this.topY - this.nextOffset());

        const label = NodeFactory.createLabel(
            { name: 'text', parent: toast, size: [this.toastWidth, FONT + 12], pos: [0, 0], text, fontSize: FONT, bold: true, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: FONT + 12 },
            this.white
        ).getComponent(Label)!;
        label.color = good ? new Color(255, 233, 168, 255) : new Color(244, 230, 192, 255);
        label.enableOutline = true;
        label.outlineColor = new Color(30, 22, 14, 230);
        label.outlineWidth = 3;

        const op = NodeFactory.opacity(toast);
        op.opacity = 0;
        Tween.stopAllByTarget(op);
        tween(op)
            .to(0.25, { opacity: 255 })
            .delay(GameConfig.TOAST_DURATION - 0.6)
            .to(0.35, { opacity: 0 })
            .call(() => toast.destroy())
            .start();
    }

    /** 多条 toast 自上而下堆叠 */
    private nextOffset(): number {
        const count = this.root.children.length - 1;
        return count * (FONT + 18);
    }
}
