import { StoryCommandType } from '../../config/StoryCommandType';
import { cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class SetFlagCommand implements IStoryCommand {
    readonly type = StoryCommandType.SetFlag;

    enter(ctx: StoryContext, advance: () => void): void {
        const key = cmdStr(ctx.command, 'key');
        ctx.state.setFlag(key);
        ctx.log('setFlag', key + ' = true');
        advance();
    }

    skip(): void {
    }

    exit(): void {
    }
}
