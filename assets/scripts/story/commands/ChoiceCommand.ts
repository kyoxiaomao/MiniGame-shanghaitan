import { StoryCommandType } from '../../config/StoryCommandType';
import { ChoiceOption, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

interface RawOption {
    text: string;
    jump: string;
}

export class ChoiceCommand implements IStoryCommand {
    readonly type = StoryCommandType.Choice;

    enter(ctx: StoryContext, _advance: () => void): void {
        const prompt = (ctx.command['prompt'] as string) ?? '';
        const raw = (ctx.command['options'] as RawOption[]) ?? [];
        const options: ChoiceOption[] = raw.map(o => ({ text: o.text, jump: o.jump }));
        ctx.log('choice', '等待选择:' + prompt);
        ctx.ui.choice.show(prompt, options, jump => {
            ctx.log('choice', '玩家选择 → ' + jump);
            ctx.startAct(jump);
        });
    }

    skip(): void {
    }

    exit(): void {
    }
}
