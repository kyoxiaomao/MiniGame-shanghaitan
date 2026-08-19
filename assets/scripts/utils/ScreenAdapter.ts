import { Node, Rect, Size, UITransform, sys, view } from 'cc';
import { GameConfig } from '../config/GameConfig';

export interface ScreenLayout {
    visibleWidth: number;
    visibleHeight: number;
    visibleLeft: number;
    visibleRight: number;
    visibleTop: number;
    visibleBottom: number;
    safeWidth: number;
    safeHeight: number;
    safeLeft: number;
    safeRight: number;
    safeTop: number;
    safeBottom: number;
    safeCenterX: number;
    safeCenterY: number;
    contentWidth: number;
    contentHeight: number;
}

export class ScreenAdapter {
    static getLayout(): ScreenLayout {
        const visible = this.getVisibleSize();
        const safeRect = this.getSafeAreaRect(visible);
        const safeX = this.clamp(safeRect.x, 0, visible.width);
        const safeY = this.clamp(safeRect.y, 0, visible.height);
        const safeWidth = this.clamp(safeRect.width, 0, visible.width - safeX);
        const safeHeight = this.clamp(safeRect.height, 0, visible.height - safeY);

        const visibleLeft = -visible.width / 2;
        const visibleBottom = -visible.height / 2;
        const safeLeft = visibleLeft + safeX;
        const safeBottom = visibleBottom + safeY;
        const safeRight = safeLeft + safeWidth;
        const safeTop = safeBottom + safeHeight;

        return {
            visibleWidth: visible.width,
            visibleHeight: visible.height,
            visibleLeft,
            visibleRight: visible.width / 2,
            visibleTop: visible.height / 2,
            visibleBottom,
            safeWidth,
            safeHeight,
            safeLeft,
            safeRight,
            safeTop,
            safeBottom,
            safeCenterX: (safeLeft + safeRight) / 2,
            safeCenterY: (safeTop + safeBottom) / 2,
            contentWidth: Math.min(GameConfig.DESIGN_WIDTH, safeWidth || GameConfig.DESIGN_WIDTH),
            contentHeight: safeHeight || GameConfig.DESIGN_HEIGHT,
        };
    }

    static applySafeRoot(node: Node): ScreenLayout {
        const layout = this.getLayout();
        const transform = this.ensureTransform(node);
        node.setPosition(layout.safeCenterX, layout.safeCenterY);
        transform.setContentSize(layout.contentWidth, layout.contentHeight);
        return layout;
    }

    static applyFullscreen(node: Node): ScreenLayout {
        const layout = this.getLayout();
        const transform = this.ensureTransform(node);
        node.setPosition(0, 0);
        transform.setContentSize(layout.visibleWidth, layout.visibleHeight);
        return layout;
    }

    static getCoverScale(contentWidth: number, contentHeight: number): number {
        const layout = this.getLayout();
        return Math.max(layout.visibleWidth / contentWidth, layout.visibleHeight / contentHeight);
    }

    /** 游戏 UI 统一缩放系数:720 设计宽下恰为 1.8,与 demo 调校值一致 */
    static uiScale(): number {
        return this.clamp(this.getLayout().safeWidth / GameConfig.UI_BASE_WIDTH, GameConfig.UI_SCALE_MIN, GameConfig.UI_SCALE_MAX);
    }

    private static getVisibleSize(): Size {
        const api = view as unknown as { getVisibleSize?: () => Size };
        return api.getVisibleSize?.() ?? new Size(GameConfig.DESIGN_WIDTH, GameConfig.DESIGN_HEIGHT);
    }

    private static getSafeAreaRect(visible: Size): Rect {
        const api = sys as unknown as { getSafeAreaRect?: (symmetric?: boolean) => Rect };
        return api.getSafeAreaRect?.() ?? new Rect(0, 0, visible.width, visible.height);
    }

    private static ensureTransform(node: Node): UITransform {
        let transform = node.getComponent(UITransform);
        if (!transform) {
            transform = node.addComponent(UITransform);
        }
        return transform;
    }

    private static clamp(value: number, min: number, max: number): number {
        return Math.max(min, Math.min(max, value));
    }
}
