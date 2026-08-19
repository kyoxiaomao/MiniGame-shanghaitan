import { Color, HorizontalTextAlignment, Label, Node, Overflow, Sprite, SpriteFrame, UIOpacity, UITransform, VerticalTextAlignment } from 'cc';

export interface BlockOptions {
    name: string;
    parent: Node;
    size: [number, number];
    pos: [number, number];
    color: Color;
    opacity?: number;
}

export interface LabelOptions {
    name: string;
    parent: Node;
    size: [number, number];
    pos: [number, number];
    text: string;
    fontSize: number;
    color?: Color;
    align?: HorizontalTextAlignment;
    valign?: VerticalTextAlignment;
    bold?: boolean;
    lineHeight?: number;
}

export class NodeFactory {
    static createNode(name: string, parent: Node): Node {
        const node = new Node(name);
        node.addComponent(UITransform);
        // Runtime-created UI nodes do not automatically inherit the parent's layer.
        // Keep them on the same render layer as the Canvas/UI root.
        node.layer = parent.layer;
        parent.addChild(node);
        return node;
    }

    /** 纯色块:白色底图 + Sprite.color 染色 */
    static createBlock(opt: BlockOptions, white: SpriteFrame): Node {
        const node = this.createNode(opt.name, opt.parent);
        node.setPosition(opt.pos[0], opt.pos[1]);
        const ut = node.getComponent(UITransform)!;
        const sp = node.addComponent(Sprite);
        // sizeMode 必须在赋 spriteFrame 之前设为 CUSTOM:默认 TRIMMED 下赋 frame
        // 会把节点尺寸重置为贴图原始大小(white.png 仅 8x8,色块会缩小到不可见)
        sp.sizeMode = Sprite.SizeMode.CUSTOM;
        sp.type = Sprite.Type.SIMPLE;
        sp.spriteFrame = white;
        sp.color = opt.color;
        ut.setContentSize(opt.size[0], opt.size[1]);
        if (opt.opacity !== undefined) {
            node.addComponent(UIOpacity).opacity = opt.opacity;
        }
        return node;
    }

    static createLabel(opt: LabelOptions, _white?: SpriteFrame): Node {
        const node = this.createNode(opt.name, opt.parent);
        node.setPosition(opt.pos[0], opt.pos[1]);
        const ut = node.getComponent(UITransform)!;
        ut.setContentSize(opt.size[0], opt.size[1]);
        const label = node.addComponent(Label);
        label.string = opt.text;
        label.fontSize = opt.fontSize;
        label.lineHeight = opt.lineHeight ?? Math.round(opt.fontSize * 1.75);
        label.color = opt.color ?? new Color(46, 36, 26, 255);
        label.horizontalAlign = opt.align ?? HorizontalTextAlignment.LEFT;
        label.verticalAlign = opt.valign ?? VerticalTextAlignment.TOP;
        label.overflow = Overflow.SHRINK;
        label.isBold = opt.bold ?? false;
        label.useSystemFont = true;
        return node;
    }

    static opacity(node: Node): UIOpacity {
        let op = node.getComponent(UIOpacity);
        if (!op) {
            op = node.addComponent(UIOpacity);
        }
        return op;
    }
}
