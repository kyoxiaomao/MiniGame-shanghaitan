import { AudioManager } from '../../core/AudioManager';
import { GameConfig } from '../../config/GameConfig';
import { StoryCommandType } from '../../config/StoryCommandType';
import { cmdStr, StoryContext } from '../StoryContext';
import { IStoryCommand } from './ICommand';

export class SayCommand implements IStoryCommand {
    readonly type = StoryCommandType.Say;

    /** 对话必须等玩家点击推进(uiAdvance),不在此处 advance,否则同幕多条 say 会同帧连闪 */
    enter(ctx: StoryContext, _advance: () => void): void {
        const speaker = cmdStr(ctx.command, 'speaker', '旁白');
        const text = cmdStr(ctx.command, 'text');
        const voice = cmdStr(ctx.command, 'voice');
        const sys = ctx.command['sys'] === true;
        ctx.log('say', (speaker === '旁白' ? '' : speaker + ':') + text.slice(0, 18) + (text.length > 18 ? '…' : ''));
        if (voice) AudioManager.playVoice(voice, { bundle: GameConfig.CHAPTER_BUNDLE });
        ctx.ui.actor.showBySpeaker(speaker);
        ctx.ui.dialog.show(speaker, text, sys);
    }

    skip(ctx: StoryContext): void {
        ctx.ui.dialog.finishTyping();
    }

    exit(): void {
        AudioManager.stopVoice();
    }
}
