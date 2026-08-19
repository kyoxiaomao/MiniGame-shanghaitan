import { AssetManager, Node, Sprite, SpriteFrame, Tween, UIOpacity, UITransform, assetManager, tween } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { NodeFactory } from '../utils/NodeFactory';
import { ScreenAdapter } from '../utils/ScreenAdapter';
import { ActorUi } from '../story/StoryContext';

/** 旁白与系统提示的 speaker,不切换立绘 */
const KEEP_SPEAKERS = ['旁白', '玩法'];

export class ActorView implements ActorUi {
    readonly root: Node;
    private bundle: AssetManager.Bundle;
    private chars: Record<string, string>;
    private sprite: Sprite;
    private op: UIOpacity;
    private current = '';

    constructor(parent: Node, bundle: AssetManager.Bundle, chars: Record<string, string>) {
        this.bundle = bundle;
        this.chars = chars;

        this.root = NodeFactory.createNode('ActorView', parent);
        this.op = this.root.addComponent(UIOpacity);
        this.op.opacity = 0;

        this.sprite = this.root.addComponent(Sprite);
        this.sprite.sizeMode = Sprite.SizeMode.TRIMMED;
        this.sprite.type = Sprite.Type.SIMPLE;
        this.root.getComponent(UITransform)!.setContentSize(GameConfig.DESIGN_WIDTH, GameConfig.DESIGN_HEIGHT);
    }

    get currentRes(): string {
        return this.current;
    }

    showBySpeaker(speaker: string): void {
        if (KEEP_SPEAKERS.includes(speaker)) return;
        const res = this.chars[speaker];
        if (!res) {
            this.current = '';
            this.hide();
            return;
        }
        if (res === this.current) return;
        this.show(res);
    }

    /** 切幕时清空立绘:新场景不该残留上一幕的人物 */
    reset(): void {
        this.current = '';
        this.hide();
    }

    private hide(): void {
        Tween.stopAllByTarget(this.op);
        tween(this.op).to(GameConfig.ACTOR_FADE, { opacity: 0 }).start();
    }

    showInstant(res: string): void {
        if (!res) return;
        this.current = res;
        this.bundle.load(`char/${res}/spriteFrame`, SpriteFrame, (err, sf) => {
            if (err || !sf) return;
            this.applyFrame(sf);
            Tween.stopAllByTarget(this.op);
            this.op.opacity = 255;
        });
    }

    private show(res: string): void {
        this.current = res;
        Tween.stopAllByTarget(this.op);
        tween(this.op)
            .to(GameConfig.ACTOR_FADE, { opacity: 0 })
            .call(() => {
                this.bundle.load(`char/${res}/spriteFrame`, SpriteFrame, (err, sf) => {
                    if (err || !sf) return;
                    this.applyFrame(sf);
                    tween(this.op)
                        .to(GameConfig.ACTOR_FADE, { opacity: 255 })
                        .start();
                });
            })
            .start();
    }

    private applyFrame(sf: SpriteFrame): void {
        const layout = ScreenAdapter.getLayout();
        const actorH = Math.round(layout.visibleHeight * GameConfig.ACTOR_MAX_HEIGHT_RATIO);
        const old = this.sprite.spriteFrame;
        this.sprite.spriteFrame = sf;
        if (old && old !== sf) {
            assetManager.releaseAsset(old);
        }
        const scale = actorH / sf.originalSize.height;
        this.root.setScale(scale, scale);
        this.root.setPosition(0, layout.visibleBottom + (actorH / 2));
    }
}
