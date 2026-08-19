import { PlatformAdapter } from '../platform/PlatformAdapter';
import { GameConfig } from '../config/GameConfig';

export interface SaveData {
    version: number;
    actId: string;
    cmdIndex: number;
    gameState: Record<string, unknown>;
    bgRes: string;
    actorRes: string;
}

export class StorageManager {
    static saveAuto(data: SaveData): void {
        PlatformAdapter.storageSet(GameConfig.SAVE_KEY, JSON.stringify(data));
    }

    static loadAuto(): SaveData | null {
        const raw = PlatformAdapter.storageGet(GameConfig.SAVE_KEY);
        if (!raw) return null;
        try {
            const data = JSON.parse(raw) as SaveData;
            return this.upgrade(data);
        } catch (e) {
            return null;
        }
    }

    static clearAuto(): void {
        PlatformAdapter.storageRemove(GameConfig.SAVE_KEY);
    }

    /** 通用轻量设置项(音频开关等), 与存档分开管理 */
    static getSetting(key: string): string | null {
        return PlatformAdapter.storageGet(key);
    }

    static setSetting(key: string, value: string): void {
        PlatformAdapter.storageSet(key, value);
    }

    /** 旧版本存档兼容升级入口:按 version 逐级迁移 */
    private static upgrade(data: SaveData): SaveData | null {
        if (data.version === GameConfig.SAVE_VERSION) return data;
        return null;
    }
}
