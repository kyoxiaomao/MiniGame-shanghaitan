import { StoryCommandType } from '../../config/StoryCommandType';
import { EventName } from '../../config/EventName';
import { EventBus } from '../../core/EventBus';
import { cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class BgCommand implements IStoryCommand {
    readonly type = StoryCommandType.Bg;

    enter(ctx: StoryContext, advance: () => void): void {
        const res = cmdStr(ctx.command, 'res');
        const night = ctx.state.period === 3;
        ctx.log('bg', '切换场景 → ' + res);
        EventBus.emit(EventName.LOG, 'bg', '切换场景 → ' + res);
        ctx.ui.scene.showBg(res, night).then(() => advance());
    }

    skip(ctx: StoryContext): void {
        ctx.ui.scene.showBgInstant(cmdStr(ctx.command, 'res'), ctx.state.period === 3);
    }

    exit(): void {
    }
}
