import { JsonAsset, resources } from 'cc';
import { GameState } from './GameState';
import { EndingDisplay } from './StoryContext';

interface EndingCondition {
    allFlags?: string[];
    kindnessMin?: number;
    foodMin?: number;
}

interface EndingDef extends EndingDisplay {
    when?: EndingCondition;
}

export class EndingResolver {
    private static defs: EndingDef[] | null = null;

    static async load(): Promise<void> {
        if (this.defs) return;
        this.defs = await new Promise<EndingDef[]>((resolve, reject) => {
            resources.load('data/endings', JsonAsset, (err, asset) => {
                if (err || !asset) reject(err);
                else resolve((asset.json as { endings: EndingDef[] }).endings);
            });
        });
    }

    /** 按表顺序返回首个满足条件的结局;无 when 的分支视为兜底 */
    static resolve(state: GameState): EndingDisplay {
        const defs = this.defs ?? [];
        for (const def of defs) {
            if (this.match(def.when, state)) {
                return { badge: def.badge, title: def.title, text: def.text, actorRes: def.actorRes };
            }
        }
        const last = defs[defs.length - 1];
        return last
            ? { badge: last.badge, title: last.title, text: last.text, actorRes: last.actorRes }
            : { badge: '', title: '', text: '' };
    }

    private static match(cond: EndingCondition | undefined, state: GameState): boolean {
        if (!cond) return true;
        if (cond.allFlags && !cond.allFlags.every(f => state.getFlag(f))) return false;
        if (cond.kindnessMin !== undefined && state.kindness() < cond.kindnessMin) return false;
        if (cond.foodMin !== undefined && state.food < cond.foodMin) return false;
        return true;
    }
}
