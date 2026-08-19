import { AssetManager, Color, EventTouch, HorizontalTextAlignment, Label, Node, Sprite, SpriteFrame, UITransform, VerticalTextAlignment } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { UiText } from '../config/UiText';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { EndingDisplay, OverlayUi } from '../story/StoryContext';
import { GameState } from '../story/GameState';

const S = ScreenAdapter.uiScale();
const CARD_W = Math.round(320 * S);
const CARD_H = Math.round(400 * S);
const TITLE_FONT = Math.round(20 * S);
const BODY_FONT = Math.round(15 * S);
const BTN_FONT = Math.round(15 * S);
const BTN_H = Math.round(40 * S);

type Mode = 'night' | 'fail' | 'ending';

export class OverlayView implements OverlayUi {
    readonly root: Node;
    private white: SpriteFrame;
    private bundle: AssetManager.Bundle;
    private dim: Node;
    private card: Node;
    private mode: Mode | null = null;

    constructor(parent: Node, white: SpriteFrame, bundle: AssetManager.Bundle) {
        this.white = white;
        this.bundle = bundle;
        const layout = ScreenAdapter.getLayout();

        this.root = NodeFactory.createNode('OverlayView', parent);
        this.root.getComponent(UITransform)!.setContentSize(layout.visibleWidth, layout.visibleHeight);
        this.dim = NodeFactory.createBlock(
            { name: 'dim', parent: this.root, size: [layout.visibleWidth, layout.visibleHeight], pos: [0, 0], color: new Color(0, 0, 0, 255), opacity: 236 },
            white
        );
        this.card = NodeFactory.createNode('card', this.root);
        this.card.setPosition(layout.safeCenterX, layout.safeCenterY);
        this.card.getComponent(UITransform)!.setContentSize(CARD_W, CARD_H);
        this.root.active = false;
    }

    get isActive(): boolean {
        return this.root.active;
    }

    hide(): void {
        this.root.active = false;
        this.mode = null;
    }

    showNight(day: number, before: number, cost: number, after: number, onConfirm: () => void): void {
        this.open('night', new Color(16, 20, 34, 240));

        this.addTitle(`第 ${day} 天 · 夜`, 0);
        this.addBody(UiText.NIGHT_SUB, GameConfig.COLOR_INK_SOFT, -46);
        this.addBody(UiText.NIGHT_EAT_LINE.replace('{n}', String(cost)), GameConfig.COLOR_INK, -78);
        this.addCalc(`${before}  − ${cost}  =  ${after}`, -110);
        this.addButton(after > 0 ? UiText.SLEEP_BUTTON : UiText.NIGHT_FALL_BUTTON, onConfirm, -CARD_H / 2 + Math.round(30 * S) + BTN_H / 2);
    }

    showFail(retryFood: number, onRetry: () => void): void {
        this.open('fail', new Color(46, 12, 8, 240));

        this.addBadge(UiText.FAIL_BADGE, 0);
        this.addTitle(UiText.FAIL_TITLE, -34);
        this.addBody(UiText.FAIL_BODY, GameConfig.COLOR_INK, -70);
        this.addBody(UiText.FAIL_APO, GameConfig.COLOR_INK_SOFT, -108);
        this.addCalc(UiText.FAIL_FOOD_RECOVER.replace('{n}', String(retryFood)), -150);
        this.addButton(UiText.FAIL_RETRY_BUTTON, onRetry, -CARD_H / 2 + Math.round(30 * S) + BTN_H / 2);
    }

    showEnding(def: EndingDisplay, state: GameState, onRestart: () => void): void {
        this.open('ending', new Color(20, 16, 10, 243));

        let y = CARD_H / 2 - Math.round(24 * S);
        if (def.actorRes) {
            this.addActor(def.actorRes, y - Math.round(60 * S));
            y -= Math.round(132 * S);
        }
        this.addBadge(def.badge, y - 14);
        this.addTitle(def.title, y - 52);
        this.addBody(def.text, GameConfig.COLOR_INK, y - 88, Math.round(120 * S), BODY_FONT);

        const flags = Object.keys(state.flags);
        const stats =
            `${UiText.END_STATS_DAY.replace('{n}', String(state.day))} · ${UiText.END_STATS_FOOD.replace('{n}', String(state.food))}\n` +
            UiText.END_STATS_FLAGS.replace('{s}', flags.length ? flags.join('、') : UiText.END_FLAGS_NONE);
        this.addBody(stats, GameConfig.COLOR_INK_SOFT, -CARD_H / 2 + Math.round(96 * S), Math.round(60 * S), Math.round(13 * S));
        this.addButton(UiText.RESTART_BUTTON, onRestart, -CARD_H / 2 + Math.round(30 * S) + BTN_H / 2);
    }

    private open(mode: Mode, dimColor: Color): void {
        this.mode = mode;
        this.root.active = true;
        this.card.removeAllChildren();
        const sprite = this.dim.getComponent(Sprite)!;
        sprite.color = dimColor;
    }

    private addTitle(text: string, y: number): void {
        NodeFactory.createLabel(
            { name: 'title', parent: this.card, size: [CARD_W - 40, TITLE_FONT + 8], pos: [0, y - TITLE_FONT / 2 - 12], text, fontSize: TITLE_FONT, bold: true, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: TITLE_FONT + 8 },
            this.white
        );
    }

    private addBadge(text: string, y: number): void {
        const label = NodeFactory.createLabel(
            { name: 'badge', parent: this.card, size: [CARD_W, 26], pos: [0, y - 13], text, fontSize: 22, color: GameConfig.COLOR_SEAL, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: 26 },
            this.white
        ).getComponent(Label)!;
    }

    private addBody(text: string, color: Color, y: number, height = 56, font = BODY_FONT): void {
        NodeFactory.createLabel(
            {
                name: 'body',
                parent: this.card,
                size: [CARD_W - Math.round(44 * S), height],
                pos: [0, y],
                text,
                fontSize: font,
                color,
                align: HorizontalTextAlignment.CENTER,
                valign: VerticalTextAlignment.CENTER,
                lineHeight: Math.round(font * 1.8),
            },
            this.white
        );
    }

    private addCalc(text: string, y: number): void {
        const node = NodeFactory.createNode('calc', this.card);
        node.setPosition(0, y - 30);
        node.getComponent(UITransform)!.setContentSize(CARD_W - 60, Math.round(22 * S) + 20);
        NodeFactory.createBlock(
            { name: 'line1', parent: node, size: [CARD_W - 60, 1], pos: [0, 10], color: GameConfig.COLOR_INK, opacity: 70 },
            this.white
        );
        NodeFactory.createBlock(
            { name: 'line2', parent: node, size: [CARD_W - 60, 1], pos: [0, -10], color: GameConfig.COLOR_INK, opacity: 70 },
            this.white
        );
        NodeFactory.createLabel(
            { name: 'text', parent: node, size: [CARD_W - 60, Math.round(22 * S)], pos: [0, 0], text, fontSize: Math.round(22 * S), bold: true, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: Math.round(22 * S) },
            this.white
        );
    }

    private addButton(text: string, onClick: () => void, y: number): void {
        const btn = NodeFactory.createNode('btn', this.card);
        btn.setPosition(0, y);
        btn.getComponent(UITransform)!.setContentSize(Math.round(160 * S), BTN_H);
        NodeFactory.createBlock(
            { name: 'bg', parent: btn, size: [Math.round(160 * S), BTN_H], pos: [0, 0], color: GameConfig.COLOR_INK },
            this.white
        );
        NodeFactory.createLabel(
            { name: 'text', parent: btn, size: [Math.round(150 * S), BTN_H], pos: [0, 0], text, fontSize: BTN_FONT, bold: true, color: GameConfig.COLOR_PAPER, align: HorizontalTextAlignment.CENTER, valign: VerticalTextAlignment.CENTER, lineHeight: BTN_H },
            this.white
        );
        btn.on(Node.EventType.TOUCH_END, (event: EventTouch) => {
            event.propagationStopped = true;
            this.hide();
            onClick();
        });
    }

    private addActor(res: string, y: number): void {
        const node = NodeFactory.createNode('actor', this.card);
        node.setPosition(0, y);
        const sp = node.addComponent(Sprite);
        sp.sizeMode = Sprite.SizeMode.TRIMMED;
        sp.type = Sprite.Type.SIMPLE;
        this.bundle.load(`char/${res}/spriteFrame`, SpriteFrame, (err, sf) => {
            if (err || !sf) return;
            sp.spriteFrame = sf;
            const scale = Math.round(120 * S) / sf.originalSize.height;
            node.setScale(scale, scale);
        });
    }
}
