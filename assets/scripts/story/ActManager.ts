import { AssetManager, assetManager, JsonAsset } from 'cc';
import { GameConfig } from '../config/GameConfig';
import { ActData } from './StoryContext';

export class ActManager {
    private static bundle: AssetManager.Bundle | null = null;
    private static cache = new Map<string, ActData>();

    static async loadBundle(): Promise<void> {
        if (this.bundle) return;
        this.bundle = await new Promise<AssetManager.Bundle>((resolve, reject) => {
            assetManager.loadBundle(GameConfig.CHAPTER_BUNDLE, (err, b) => {
                if (err || !b) reject(err);
                else resolve(b);
            });
        });
    }

    static async loadAct(actId: string): Promise<ActData> {
        await this.loadBundle();
        const cached = this.cache.get(actId);
        if (cached) return cached;
        const data = await new Promise<ActData>((resolve, reject) => {
            this.bundle!.load(`acts/${actId}`, JsonAsset, (err, asset) => {
                if (err || !asset) reject(err);
                else resolve(asset.json as ActData);
            });
        });
        this.cache.set(actId, data);
        return data;
    }
}
