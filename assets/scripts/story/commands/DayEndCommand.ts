import { StoryCommandType } from '../../config/StoryCommandType';
import { EventName } from '../../config/EventName';
import { EventBus } from '../../core/EventBus';
import { UiText } from '../../config/UiText';
import { cmdNum, cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class DayEndCommand implements IStoryCommand {
    readonly type = StoryCommandType.DayEnd;

    enter(ctx: StoryContext, _advance: () => void): void {
        const cost = cmdNum(ctx.command, 'cost', 3);
        const next = cmdStr(ctx.command, 'next');
        const fail = cmdStr(ctx.command, 'fail');
        const before = ctx.state.food;
        const after = ctx.state.addFood(-cost);
        ctx.ui.hud.refresh();
        ctx.log('dayEnd', `第${ctx.state.day}天结算:food ${before} − ${cost} = ${after}`);
        EventBus.emit(EventName.DAY_END, ctx.state.day, after);

        ctx.ui.overlay.showNight(ctx.state.day, before, cost, after, () => {
            if (after > 0) {
                ctx.state.day++;
                ctx.state.period = 0;
                ctx.ui.hud.refresh();
                ctx.ui.scene.setNight(false);
                ctx.ui.toast.show(UiText.DAY_DAWN_TOAST.replace('{n}', String(ctx.state.day)), true);
                ctx.log('dayEnd', `天亮 → 第${ctx.state.day}天(自动存档点)`);
                ctx.startAct(next);
            } else {
                ctx.log('fail', 'food = 0,跳转失败幕');
                ctx.startAct(fail);
            }
        });
    }

    skip(): void {
    }

    exit(): void {
    }
}
