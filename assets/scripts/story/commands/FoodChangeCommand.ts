import { StoryCommandType } from '../../config/StoryCommandType';
import { EventName } from '../../config/EventName';
import { EventBus } from '../../core/EventBus';
import { UiText } from '../../config/UiText';
import { cmdNum, cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class FoodChangeCommand implements IStoryCommand {
    readonly type = StoryCommandType.FoodChange;

    enter(ctx: StoryContext, advance: () => void): void {
        const amount = cmdNum(ctx.command, 'amount');
        const reason = cmdStr(ctx.command, 'reason');
        const before = ctx.state.food;
        const after = ctx.state.addFood(amount);
        ctx.ui.hud.refresh();
        const sign = amount > 0 ? '+' : '';
        ctx.ui.toast.show(
            UiText.FOOD_TOAST.replace('{sign}', sign).replace('{n}', String(amount)).replace('{reason}', reason),
            amount > 0
        );
        ctx.log('food', `${sign}${amount} 馒头(${before} → ${after})`);
        EventBus.emit(EventName.FOOD_CHANGE, before, after);
        advance();
    }

    skip(): void {
    }

    exit(): void {
    }
}
