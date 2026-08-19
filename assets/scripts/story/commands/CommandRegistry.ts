import { IStoryCommand } from './ICommand';
import { BgCommand } from './BgCommand';
import { BgmCommand } from './BgmCommand';
import { SayCommand } from './SayCommand';
import { ChoiceCommand } from './ChoiceCommand';
import { JumpCommand } from './JumpCommand';
import { SetFlagCommand } from './SetFlagCommand';
import { FoodChangeCommand } from './FoodChangeCommand';
import { AdvancePeriodCommand } from './AdvancePeriodCommand';
import { DayEndCommand } from './DayEndCommand';
import { EndingCommand } from './EndingCommand';

export class CommandRegistry {
    private static commands = new Map<string, IStoryCommand>();

    static init(): void {
        const list: IStoryCommand[] = [
            new BgCommand(),
            new BgmCommand(),
            new SayCommand(),
            new ChoiceCommand(),
            new JumpCommand(),
            new SetFlagCommand(),
            new FoodChangeCommand(),
            new AdvancePeriodCommand(),
            new DayEndCommand(),
            new EndingCommand(),
        ];
        list.forEach(c => this.commands.set(c.type, c));
    }

    static get(type: string): IStoryCommand | undefined {
        return this.commands.get(type);
    }
}
