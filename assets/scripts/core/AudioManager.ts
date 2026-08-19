import { AudioClip, AudioSource, Input, Node, assetManager, director, input, isValid, resources } from 'cc';
import { EventBus } from './EventBus';
import { EventName } from '../config/EventName';
import { GameConfig } from '../config/GameConfig';
import { StorageManager } from './StorageManager';

export interface BgmOptions {
    /** 从指定已加载的 Bundle 取音频(章节剧情 BGM);缺省走 resources(全局 BGM) */
    bundle?: string;
    /** 该曲相对音量(0~1,与全局 BGM_VOLUME 相乘;缺省 1) */
    volume?: number;
}

/** 对白语音选项 */
export interface VoiceOptions {
    /** 语音所在 Bundle(章节对白语音) */
    bundle?: string;
    /** 语音播放期间 BGM 压低到该比例(0~1,缺省 0.3) */
    duckVolume?: number;
}

/**
 * 全局音频管理: BGM 经 resources 加载后由常驻 AudioSource 循环播放, 跨场景不断歌。
 * GAME_HIDE 暂停 / GAME_SHOW 恢复; 移动端浏览器自动播放被拦截时, 首次触摸兜底恢复。
 * 静音为用户偏好, 经 StorageManager 持久化, 重启后保持。
 */
export class AudioManager {
    private static source: AudioSource | null = null;
    private static voiceSource: AudioSource | null = null;
    private static clipCache = new Map<string, AudioClip>();
    private static currentBgm = '';
    private static currentVolume = 1;
    private static pausedByHide = false;
    private static muted = false;
    private static inited = false;
    private static ducking = false;

    /** 启动界面与主场景各调用一次, 重复调用无副作用 */
    static init(): void {
        if (this.inited) return;
        this.inited = true;
        this.muted = StorageManager.getSetting(GameConfig.MUTE_KEY) === '1';
        EventBus.on(EventName.GAME_HIDE, () => this.pause());
        EventBus.on(EventName.GAME_SHOW, () => this.resume());
        input.on(Input.EventType.TOUCH_START, this.onAnyTouch, this);
    }

    static get isMuted(): boolean {
        return this.muted;
    }

    static setMuted(muted: boolean): void {
        if (this.muted === muted) return;
        this.muted = muted;
        StorageManager.setSetting(GameConfig.MUTE_KEY, muted ? '1' : '0');
        if (!this.source) return;
        if (muted) {
            // pause 保留播放进度, 取消静音后从原位置继续
            if (this.source.playing) this.source.pause();
        } else if (this.currentBgm && !this.pausedByHide) {
            this.source.play();
        }
    }

    /** res 为相对路径不含扩展名; 主包资源如 'audio/bgm_title', 章节资源传 bundle 选项 */
    static playBgm(res: string, opts?: BgmOptions): void {
        const key = this.cacheKey(res, opts?.bundle);
        const vol = Math.min(1, Math.max(0, opts?.volume ?? 1));
        if (this.currentBgm === key) {
            if (this.currentVolume !== vol && this.source) {
                this.currentVolume = vol;
                this.source.volume = GameConfig.BGM_VOLUME * vol;
            }
            if (this.source && !this.source.playing && !this.pausedByHide && !this.muted) this.source.play();
            return;
        }
        this.currentBgm = key;
        this.currentVolume = vol;
        this.pausedByHide = false;
        this.loadClip(res, opts?.bundle)
            .then(clip => {
                if (this.currentBgm !== key) return;
                const src = this.ensureSource();
                src.stop();
                src.clip = clip;
                src.loop = true;
                src.volume = GameConfig.BGM_VOLUME * this.currentVolume;
                if (!this.muted) src.play();
            })
            .catch(err => console.warn('[AudioManager] BGM 加载失败:', key, err));
    }

    static stopBgm(): void {
        this.currentBgm = '';
        this.currentVolume = 1;
        this.pausedByHide = false;
        if (this.source) {
            this.source.stop();
            this.source.clip = null;
        }
    }

    /** 播放对白语音; 会先停上一句并压低 BGM, 播完自动恢复。res 不含扩展名 */
    static playVoice(res: string, opts?: VoiceOptions): void {
        if (this.muted) return;
        this.stopVoice();
        this.loadClip(res, opts?.bundle)
            .then(clip => {
                const src = this.ensureVoiceSource();
                src.clip = clip;
                src.volume = GameConfig.VOICE_VOLUME;
                src.play();
                this.duckBgm(opts?.duckVolume ?? GameConfig.VOICE_DUCK_VOLUME);
                src.node.once(AudioSource.ENDED, () => this.unduckBgm());
            })
            .catch(err => console.warn('[AudioManager] 语音加载失败:', res, err));
    }

    /** 立即停止语音并恢复 BGM 音量 */
    static stopVoice(): void {
        if (this.voiceSource) {
            this.voiceSource.stop();
            this.voiceSource.clip = null;
        }
        this.unduckBgm();
    }

    private static duckBgm(ratio: number): void {
        this.ducking = true;
        if (this.source && this.currentBgm) {
            this.source.volume = GameConfig.BGM_VOLUME * this.currentVolume * ratio;
        }
    }

    private static unduckBgm(): void {
        if (!this.ducking) return;
        this.ducking = false;
        if (this.source && this.currentBgm) {
            this.source.volume = GameConfig.BGM_VOLUME * this.currentVolume;
        }
    }

    private static ensureVoiceSource(): AudioSource {
        if (this.voiceSource && isValid(this.voiceSource.node)) return this.voiceSource;
        const scene = director.getScene();
        if (!scene) throw new Error('场景未就绪, 无法创建音频常驻节点');
        const node = new Node('AudioVoice');
        scene.addChild(node);
        director.addPersistRootNode(node);
        const src = node.addComponent(AudioSource);
        src.playOnAwake = false;
        this.voiceSource = src;
        return src;
    }

    static get playingBgm(): string {
        return this.currentBgm;
    }

    private static pause(): void {
        if (!this.source || !this.source.playing) return;
        this.source.pause();
        this.pausedByHide = true;
    }

    private static resume(): void {
        if (!this.source || !this.currentBgm || this.muted || !this.pausedByHide) return;
        this.pausedByHide = false;
        if (!this.source.playing) this.source.play();
    }

    private static onAnyTouch(): void {
        if (!this.source || !this.currentBgm || this.muted || this.pausedByHide) return;
        if (!this.source.playing) this.source.play();
    }

    private static ensureSource(): AudioSource {
        if (this.source && isValid(this.source.node)) return this.source;
        const scene = director.getScene();
        if (!scene) throw new Error('场景未就绪, 无法创建音频常驻节点');
        const node = new Node('AudioManager');
        scene.addChild(node);
        director.addPersistRootNode(node);
        const src = node.addComponent(AudioSource);
        src.playOnAwake = false;
        this.source = src;
        return src;
    }

    private static loadClip(res: string, bundleName?: string): Promise<AudioClip> {
        const key = this.cacheKey(res, bundleName);
        const cached = this.clipCache.get(key);
        if (cached && isValid(cached)) return Promise.resolve(cached);
        const bundle = bundleName ? assetManager.bundles.get(bundleName) : null;
        if (bundleName && !bundle) {
            return Promise.reject(new Error('Bundle 未加载: ' + bundleName));
        }
        return new Promise((resolve, reject) => {
            const onDone = (err: Error | null, clip?: AudioClip) => {
                if (err || !clip) {
                    reject(err ?? new Error('BGM 资源不存在: ' + key));
                } else {
                    this.clipCache.set(key, clip);
                    resolve(clip);
                }
            };
            if (bundle) bundle.load(res, AudioClip, onDone);
            else resources.load(res, AudioClip, onDone);
        });
    }

    private static cacheKey(res: string, bundleName?: string): string {
        return bundleName ? `${bundleName}:${res}` : res;
    }
}
