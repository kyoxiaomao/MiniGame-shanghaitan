import { SpriteFrame } from 'cc';
import { Color, HorizontalTextAlignment, Label, Node, UITransform } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { EventName } from '../config/EventName';
import { EventBus } from '../core/EventBus';
import { NodeFactory } from '../utils/NodeFactory';

const MAX_LINES = 10;
const FONT = 18;
const WIDTH = 480;
const LINE_H = FONT + 6;

export class DebugPanel {
    readonly root: Node;
    private lines: string[] = [];
    private label: Label;

    constructor(parent: Node, white: SpriteFrame) {
        const parentHeight = parent.getComponent(UITransform)?.contentSize.height ?? GameConfig.DESIGN_HEIGHT;
        this.root = NodeFactory.createNode('DebugPanel', parent);
        this.root.setPosition(0, -parentHeight / 2 + (MAX_LINES * LINE_H) / 2 + 24);
        this.label = NodeFactory.createLabel(
            {
                name: 'log',
                parent: this.root,
                size: [WIDTH, MAX_LINES * LINE_H],
                pos: [0, 0],
                text: '',
                fontSize: FONT,
                color: new Color(220, 205, 165, 255),
                align: HorizontalTextAlignment.LEFT,
            },
            white
        ).getComponent(Label)!;
        EventBus.on(EventName.LOG, (tag: unknown, msg: unknown) => {
            this.push(`[${String(tag)}] ${String(msg)}`);
        });
    }

    private push(line: string): void {
        this.lines.push(line);
        if (this.lines.length > MAX_LINES) {
            this.lines.shift();
        }
        this.label.string = this.lines.join('\n');
    }
}
