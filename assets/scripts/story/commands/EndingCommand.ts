import { StoryCommandType } from '../../config/StoryCommandType';
import { GameConfig } from '../../config/GameConfig';
import { StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';
import { EndingResolver } from '../EndingResolver';

export class EndingCommand implements IStoryCommand {
    readonly type = StoryCommandType.Ending;

    enter(ctx: StoryContext, _advance: () => void): void {
        const def = EndingResolver.resolve(ctx.state);
        ctx.log('ending', '触发结局 → ' + def.title);
        ctx.ui.overlay.showEnding(def, ctx.state, () => {
            ctx.state.reset();
            ctx.ui.hud.refresh();
            ctx.startAct(GameConfig.ENTRY_ACT_ID);
        });
    }

    skip(): void {
    }

    exit(): void {
    }
}
