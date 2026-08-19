import { GameConfig } from '../../config/GameConfig';
import { StoryCommandType } from '../../config/StoryCommandType';
import { AudioManager } from '../../core/AudioManager';
import { cmdNum, cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

/** 切换剧情 BGM: res 为章节 Bundle 内 audio/ 目录下的资源名;res 为空时停止 */
export class BgmCommand implements IStoryCommand {
    readonly type = StoryCommandType.Bgm;

    enter(ctx: StoryContext, advance: () => void): void {
        this.apply(ctx);
        advance();
    }

    skip(ctx: StoryContext): void {
        this.apply(ctx);
    }

    exit(): void {
    }

    private apply(ctx: StoryContext): void {
        const res = cmdStr(ctx.command, 'res');
        if (!res) {
            AudioManager.stopBgm();
            return;
        }
        ctx.log('bgm', '切换音乐 → ' + res);
        const volume = cmdNum(ctx.command, 'volume', 1);
        AudioManager.playBgm(`audio/${res}`, { bundle: GameConfig.CHAPTER_BUNDLE, volume });
    }
}
