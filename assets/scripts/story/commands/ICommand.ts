import { StoryCommandType } from '../../config/StoryCommandType';
import { StoryContext } from '../StoryContext';

export interface IStoryCommand {
    readonly type: StoryCommandType;

    enter(ctx: StoryContext, advance: () => void): void;

    skip(ctx: StoryContext): void;

    exit(ctx: StoryContext): void;
}
