import { Color } from 'cc';

export class GameConfig {
    static readonly DESIGN_WIDTH = 720;
    static readonly DESIGN_HEIGHT = 1280;

    static readonly CHAPTER_BUNDLE = 'chapter01';
    static readonly ENTRY_ACT_ID = 'act_01_01';

    /** 开始界面 BGM, resources 相对路径不含扩展名 */
    static readonly TITLE_BGM = 'audio/bgm_title';
    /** BGM 音量(0~1) */
    static readonly BGM_VOLUME = 0.6;
    /** 对白语音音量(0~1) */
    static readonly VOICE_VOLUME = 1;
    /** 语音播放期间 BGM 压低比例 */
    static readonly VOICE_DUCK_VOLUME = 0.3;
    /** BGM 静音偏好存储键 */
    static readonly MUTE_KEY = 'shanghaitan_muted';

    static readonly FOOD_INIT = 6;
    static readonly FOOD_MAX = 10;
    static readonly FAIL_RETRY_FOOD = 2;

    static readonly SAVE_VERSION = 1;
    static readonly SAVE_KEY = 'shanghaitan_autosave';

    /** HUD 状态栏高度基准(乘 uiScale 使用),SceneView 场景标签也依赖它避让 */
    static readonly HUD_BAR_BASE = 46;

    static readonly TYPE_INTERVAL = 0.032;
    static readonly BG_FADE = 0.42;
    static readonly ACTOR_FADE = 0.18;
    static readonly ACTOR_MAX_HEIGHT_RATIO = 0.62;
    static readonly GRAD_HEIGHT_RATIO = 0.46;
    static readonly NIGHT_MASK_OPACITY = 102;
    static readonly TOAST_DURATION = 1.9;

    static readonly SHOW_DEBUG_PANEL = false;

    /** UI 缩放基准:HTML demo 舞台宽 400,S=1.8 即由 720/400 推算而来 */
    static readonly UI_BASE_WIDTH = 400;
    static readonly UI_SCALE_MIN = 1.6;
    static readonly UI_SCALE_MAX = 2.2;

    static readonly COLOR_PAPER = new Color(244, 234, 212, 255);
    static readonly COLOR_PAPER_TRANSPARENT = new Color(244, 234, 212, 0);
    static readonly COLOR_INK = new Color(46, 36, 26, 255);
    static readonly COLOR_INK_SOFT = new Color(107, 90, 69, 255);
    static readonly COLOR_SEAL = new Color(166, 58, 43, 255);
    static readonly COLOR_GOLD = new Color(185, 138, 62, 255);
}
