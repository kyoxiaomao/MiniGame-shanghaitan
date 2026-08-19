import { GameState } from './GameState';
import { StoryCommandType } from '../config/StoryCommandType';

export interface RawCommand {
    type: string;
    [key: string]: unknown;
}

export interface ActData {
    id: string;
    retry?: string;
    commands: RawCommand[];
}

export interface ChoiceOption {
    text: string;
    jump: string;
}

export interface SceneUi {
    showBg(res: string, night: boolean): Promise<void>;
    showBgInstant(res: string, night: boolean): void;
    setNight(on: boolean): void;
    updateTag(): void;
    get currentRes(): string;
}

export interface ActorUi {
    showBySpeaker(speaker: string): void;
    showInstant(res: string): void;
    reset(): void;
    get currentRes(): string;
}

export interface DialogUi {
    show(speaker: string, text: string, sys: boolean): void;
    readonly typing: boolean;
    finishTyping(): void;
}

export interface ChoiceUi {
    show(prompt: string, options: ChoiceOption[], onPick: (jump: string) => void): void;
}

export interface HudUi {
    refresh(): void;
}

export interface ToastUi {
    show(text: string, good: boolean): void;
}

export interface OverlayUi {
    showNight(day: number, before: number, cost: number, after: number, onConfirm: () => void): void;
    showFail(retryFood: number, onRetry: () => void): void;
    showEnding(def: EndingDisplay, state: GameState, onRestart: () => void): void;
}

export interface EndingDisplay {
    badge: string;
    title: string;
    text: string;
    actorRes?: string;
}

export interface StoryUi {
    scene: SceneUi;
    actor: ActorUi;
    dialog: DialogUi;
    choice: ChoiceUi;
    hud: HudUi;
    toast: ToastUi;
    overlay: OverlayUi;
}

export interface StoryContext {
    readonly state: GameState;
    readonly ui: StoryUi;
    command: RawCommand;
    actId: string;
    startAct(actId: string, fromIndex?: number): void;
    advance(): void;
    log(tag: string, msg: string): void;
}

export function cmdStr(cmd: RawCommand, key: string, def = ''): string {
    const v = cmd[key];
    return typeof v === 'string' ? v : def;
}

export function cmdNum(cmd: RawCommand, key: string, def = 0): number {
    const v = cmd[key];
    return typeof v === 'number' ? v : def;
}

export function cmdCommandType(cmd: RawCommand): StoryCommandType {
    return cmd.type as StoryCommandType;
}
