import { AssetManager, Color, HorizontalTextAlignment, Label, Node, Sprite, SpriteFrame, Tween, UIOpacity, UITransform, VerticalTextAlignment, assetManager, tween } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { UiText } from '../config/UiText';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { SceneUi } from '../story/StoryContext';
import { gameState } from '../story/GameState';

const S = ScreenAdapter.uiScale();
const TAG_FONT = Math.round(15 * S);
const TAG_PAD_H = Math.round(12 * S);
const TAG_PAD_V = Math.round(6 * S);
const TAG_MARGIN = Math.round(16 * S);
const TAG_GAP_BELOW_BAR = Math.round(10 * S);

export class SceneView implements SceneUi {
    readonly root: Node;
    readonly actorParent: Node;
    private bundle: AssetManager.Bundle;
    private white: SpriteFrame;
    private sceneNames: Record<string, string>;
    private bgNode: Node;
    private bgSprite: Sprite;
    private gradSprite: Sprite;
    private tagBg: Node;
    private tagBlock: Node;
    private tagLabel: Label;
    private tagBaseX = 0;
    private tagY = 0;
    private fadeCover: Node;
    private nightMask: Node;
    private current = '';

    constructor(parent: Node, bundle: AssetManager.Bundle, white: SpriteFrame, sceneNames: Record<string, string>) {
        this.bundle = bundle;
        this.white = white;
        this.sceneNames = sceneNames;
        const layout = ScreenAdapter.getLayout();
        const gradH = Math.round(layout.visibleHeight * GameConfig.GRAD_HEIGHT_RATIO);

        this.root = NodeFactory.createNode('SceneView', parent);
        this.root.getComponent(UITransform)!.setContentSize(layout.visibleWidth, layout.visibleHeight);

        this.bgNode = NodeFactory.createNode('bg', this.root);
        this.bgNode.getComponent(UITransform)!.setContentSize(layout.visibleWidth, layout.visibleHeight);
        this.bgSprite = this.bgNode.addComponent(Sprite);
        this.bgSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        this.bgSprite.type = Sprite.Type.SIMPLE;

        this.nightMask = NodeFactory.createBlock(
            {
                name: 'nightMask',
                parent: this.root,
                size: [layout.visibleWidth, layout.visibleHeight],
                pos: [0, 0],
                color: new Color(0, 0, 0, 255),
                opacity: 0,
            },
            white
        );

        this.actorParent = NodeFactory.createNode('actorSlot', this.root);

        const gradNode = NodeFactory.createNode('gradPaper', this.root);
        gradNode.setPosition(0, layout.visibleBottom + gradH / 2);
        gradNode.getComponent(UITransform)!.setContentSize(layout.visibleWidth, gradH);
        this.gradSprite = gradNode.addComponent(Sprite);
        this.gradSprite.sizeMode = Sprite.SizeMode.CUSTOM;
        this.gradSprite.type = Sprite.Type.SIMPLE;
        bundle.load('bg/grad_paper/spriteFrame', SpriteFrame, (err, sf) => {
            if (!err && sf) this.gradSprite.spriteFrame = sf;
        });

        // 场景标签:置顶于 HUD 状态栏正下方、左缘对齐,宽度随文字自适应
        const tagH = TAG_FONT + TAG_PAD_V * 2;
        this.tagBaseX = layout.safeLeft + TAG_MARGIN;
        this.tagY = layout.safeTop - Math.round(GameConfig.HUD_BAR_BASE * S) - TAG_GAP_BELOW_BAR - tagH / 2;
        this.tagBg = NodeFactory.createNode('sceneTag', this.root);
        this.tagBg.setPosition(this.tagBaseX, this.tagY);
        this.tagBg.getComponent(UITransform)!.setContentSize(tagH, tagH);
        this.tagBlock = NodeFactory.createBlock(
            {
                name: 'tagBgBlock',
                parent: this.tagBg,
                size: [tagH, tagH],
                pos: [0, 0],
                color: new Color(30, 22, 14, 160),
            },
            white
        );
        this.tagLabel = NodeFactory.createLabel(
            {
                name: 'tagText',
                parent: this.tagBg,
                size: [tagH - TAG_PAD_H, tagH],
                pos: [0, 0],
                text: '',
                fontSize: TAG_FONT,
                color: new Color(255, 248, 230, 255),
                align: HorizontalTextAlignment.CENTER,
                valign: VerticalTextAlignment.CENTER,
                lineHeight: tagH,
            }
        ).getComponent(Label)!;
        this.tagBg.active = false;

        this.fadeCover = NodeFactory.createBlock(
            {
                name: 'fadeCover',
                parent: this.root,
                size: [layout.visibleWidth, layout.visibleHeight],
                pos: [0, 0],
                color: new Color(0, 0, 0, 255),
                opacity: 0,
            },
            white
        );
    }

    get currentRes(): string {
        return this.current;
    }

    showBg(res: string, night: boolean): Promise<void> {
        return new Promise(resolve => {
            const half = GameConfig.BG_FADE / 2;
            const op = NodeFactory.opacity(this.fadeCover);
            Tween.stopAllByTarget(op);
            tween(op)
                .to(half, { opacity: 255 })
                .call(() => {
                    this.applyBg(res, night).then(() => {
                        tween(op)
                            .to(half, { opacity: 0 })
                            .call(() => resolve())
                            .start();
                    });
                })
                .start();
        });
    }

    showBgInstant(res: string, night: boolean): void {
        const op = NodeFactory.opacity(this.fadeCover);
        Tween.stopAllByTarget(op);
        op.opacity = 0;
        this.applyBg(res, night);
    }

    setNight(on: boolean): void {
        const target = on ? GameConfig.NIGHT_MASK_OPACITY : 0;
        const op = NodeFactory.opacity(this.nightMask);
        Tween.stopAllByTarget(op);
        tween(op).to(0.3, { opacity: target }).start();
    }

    updateTag(): void {
        const name = this.sceneNames[this.current] ?? this.current;
        const text = name ? `${name} · ${UiText.PERIOD_NAMES[gameState.period] ?? ''}` : '';
        this.tagLabel.string = text;
        this.tagBg.active = !!text;
        if (!text) return;
        const h = TAG_FONT + TAG_PAD_V * 2;
        const w = Math.round(this.measureTagWidth(text) + TAG_PAD_H * 2);
        this.tagBg.getComponent(UITransform)!.setContentSize(w, h);
        this.tagBlock.getComponent(UITransform)!.setContentSize(w, h);
        this.tagLabel.node.getComponent(UITransform)!.setContentSize(Math.max(1, w - TAG_PAD_H), h);
        this.tagBg.setPosition(this.tagBaseX + w / 2, this.tagY);
    }

    /** 按全角/半角估宽:系统字体无同步测量接口,误差由左右留白吸收 */
    private measureTagWidth(text: string): number {
        let w = 0;
        for (const ch of text) {
            w += ch.charCodeAt(0) > 0x2e80 ? TAG_FONT : TAG_FONT * 0.6;
        }
        return w;
    }

    private async applyBg(res: string, night: boolean): Promise<void> {
        const sf = await this.loadSprite(`bg/${res}/spriteFrame`);
        const old = this.bgSprite.spriteFrame;
        this.bgSprite.spriteFrame = sf;
        this.fitBackground(sf);
        if (old && old !== sf) {
            assetManager.releaseAsset(old);
        }
        this.current = res;
        this.setNight(night);
        this.updateTag();
    }

    private loadSprite(path: string): Promise<SpriteFrame> {
        return new Promise((resolve, reject) => {
            this.bundle.load(path, SpriteFrame, (err, sf) => {
                if (err || !sf) reject(err);
                else resolve(sf);
            });
        });
    }

    private fitBackground(sf: SpriteFrame): void {
        const size = sf.originalSize;
        this.bgNode.getComponent(UITransform)!.setContentSize(size.width, size.height);
        const scale = ScreenAdapter.getCoverScale(size.width, size.height);
        this.bgNode.setScale(scale, scale);
    }
}
