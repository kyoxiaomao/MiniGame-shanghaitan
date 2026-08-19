import { EventBus } from '../core/EventBus';
import { EventName } from '../config/EventName';
import { PlatformAdapter } from './PlatformAdapter';

export class LifecycleBridge {
    private static inited = false;

    static init(): void {
        if (this.inited) return;
        this.inited = true;

        PlatformAdapter.onHide(() => EventBus.emit(EventName.GAME_HIDE));
        PlatformAdapter.onShow(() => EventBus.emit(EventName.GAME_SHOW));

        if (!PlatformAdapter.isWechat && typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                if (document.hidden) {
                    EventBus.emit(EventName.GAME_HIDE);
                } else {
                    EventBus.emit(EventName.GAME_SHOW);
                }
            });
        }
    }
}
