import { EventName } from '../config/EventName';
import { GameConfig } from '../config/GameConfig';
import { EventBus } from '../core/EventBus';
import { StorageManager } from '../core/StorageManager';
import { CommandRegistry } from './commands/CommandRegistry';
import { IStoryCommand } from './commands/ICommand';
import { ActManager } from './ActManager';
import { EndingResolver } from './EndingResolver';
import { RawCommand, StoryContext } from './StoryContext';
import { gameState } from './GameState';

export class StoryEngine {
    private ctx: StoryContext;
    private actCommands: RawCommand[] = [];
    private index = 0;
    private activeCommand: IStoryCommand | null = null;
    private switching = false;

    constructor(ctx: StoryContext) {
        this.ctx = ctx;
        CommandRegistry.init();
    }

    /** keepActor: 存档恢复时已按 actorRes 还原立绘,跳过重置 */
    async startAct(actId: string, fromIndex = 0, keepActor = false): Promise<void> {
        if (this.switching) return;
        this.switching = true;
        try {
            this.exitActive();
            if (!keepActor) this.ctx.ui.actor.reset();
            const act = await ActManager.loadAct(actId);

            if (act.retry !== undefined) {
                this.runFailAct(act.retry, actId);
                return;
            }

            this.actCommands = act.commands;
            this.index = fromIndex;
            this.ctx.actId = actId;
            EventBus.emit(EventName.ACT_START, actId);
            this.log('jump', '载入幕 → ' + actId);
            this.autoSave(actId, fromIndex);
            this.step();
        } catch (e) {
            this.log('error', `载入幕失败: ${actId} → ${String(e)}`);
        } finally {
            this.switching = false;
        }
    }

    /** 对话框点击:打字中→补全;否则推进下一条 */
    uiAdvance(): void {
        if (this.ctx.ui.dialog.typing) {
            this.ctx.ui.dialog.finishTyping();
            return;
        }
        this.step();
    }

    restart(): void {
        gameState.reset();
        this.ctx.ui.hud.refresh();
        this.startAct(GameConfig.ENTRY_ACT_ID);
    }

    private step(): void {
        if (this.index >= this.actCommands.length) {
            EventBus.emit(EventName.ACT_END, this.ctx.actId);
            return;
        }
        const cmd = this.actCommands[this.index++];
        this.autoSave(this.ctx.actId, this.index);
        const command = CommandRegistry.get(cmd.type);
        if (!command) {
            this.log('error', `未注册的指令类型: ${cmd.type}`);
            this.step();
            return;
        }
        this.activeCommand = command;
        this.ctx.command = cmd;
        command.enter(this.ctx, () => this.step());
    }

    private runFailAct(retryActId: string, failActId: string): void {
        gameState.food = GameConfig.FAIL_RETRY_FOOD;
        gameState.period = 0;
        this.ctx.ui.hud.refresh();
        this.actCommands = [];
        this.ctx.actId = failActId;
        this.log('fail', `轻惩罚重来 → ${retryActId}`);
        this.ctx.ui.overlay.showFail(GameConfig.FAIL_RETRY_FOOD, () => {
            this.startAct(retryActId);
        });
    }

    private exitActive(): void {
        this.activeCommand?.exit(this.ctx);
        this.activeCommand = null;
    }

    private autoSave(actId: string, cmdIndex: number): void {
        StorageManager.saveAuto({
            version: GameConfig.SAVE_VERSION,
            actId,
            cmdIndex,
            gameState: gameState.snapshot(),
            bgRes: this.ctx.ui.scene.currentRes,
            actorRes: this.ctx.ui.actor.currentRes,
        });
    }

    private log(tag: string, msg: string): void {
        this.ctx.log(tag, msg);
        EventBus.emit(EventName.LOG, tag, msg);
    }
}
