import { StoryCommandType } from '../../config/StoryCommandType';
import { EventName } from '../../config/EventName';
import { EventBus } from '../../core/EventBus';
import { UiText } from '../../config/UiText';
import { StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class AdvancePeriodCommand implements IStoryCommand {
    readonly type = StoryCommandType.AdvancePeriod;

    enter(ctx: StoryContext, advance: () => void): void {
        const from = UiText.PERIOD_NAMES[ctx.state.period] ?? '?';
        ctx.state.period++;
        ctx.ui.hud.refresh();
        ctx.ui.scene.setNight(ctx.state.period === 3);
        ctx.ui.scene.updateTag();
        ctx.log('period', `${from} → ${UiText.PERIOD_NAMES[ctx.state.period] ?? '?'}`);
        EventBus.emit(EventName.PERIOD_CHANGE, ctx.state.period);
        advance();
    }

    skip(): void {
    }

    exit(): void {
    }
}
