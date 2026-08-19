import { GameConfig } from '../config/GameConfig';

export class GameState {
    day = 1;
    period = 0;
    food = GameConfig.FOOD_INIT;
    readonly foodMax = GameConfig.FOOD_MAX;
    flags: Record<string, boolean> = {};

    kindness(): number {
        return (this.flags['kind'] ? 1 : 0) + (this.flags['kind2'] ? 1 : 0);
    }

    getFlag(key: string): boolean {
        return !!this.flags[key];
    }

    setFlag(key: string, value = true): void {
        this.flags[key] = value;
    }

    addFood(amount: number): number {
        this.food = Math.max(0, Math.min(this.foodMax, this.food + amount));
        return this.food;
    }

    reset(): void {
        this.day = 1;
        this.period = 0;
        this.food = GameConfig.FOOD_INIT;
        this.flags = {};
    }

    snapshot(): Record<string, unknown> {
        return {
            day: this.day,
            period: this.period,
            food: this.food,
            flags: { ...this.flags },
        };
    }

    restore(data: Record<string, unknown>): void {
        this.day = (data['day'] as number) ?? 1;
        this.period = (data['period'] as number) ?? 0;
        this.food = (data['food'] as number) ?? GameConfig.FOOD_INIT;
        this.flags = (data['flags'] as Record<string, boolean>) ?? {};
    }
}

export const gameState = new GameState();
