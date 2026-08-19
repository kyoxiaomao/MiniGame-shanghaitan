import { StoryCommandType } from '../../config/StoryCommandType';
import { cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class JumpCommand implements IStoryCommand {
    readonly type = StoryCommandType.Jump;

    enter(ctx: StoryContext, _advance: () => void): void {
        const to = cmdStr(ctx.command, 'to');
        ctx.log('jump', '载入幕 → ' + to);
        ctx.startAct(to);
    }

    skip(): void {
    }

    exit(): void {
    }
}
