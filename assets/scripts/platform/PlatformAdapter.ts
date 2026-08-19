declare const wx: {
    setStorageSync(key: string, value: string): void;
    getStorageSync(key: string): string;
    removeStorageSync(key: string): void;
    onShow(cb: () => void): void;
    onHide(cb: () => void): void;
    getSystemInfoSync(): { safeArea?: { top: number } };
};

export class PlatformAdapter {
    static get isWechat(): boolean {
        return typeof wx !== 'undefined';
    }

    static storageGet(key: string): string | null {
        if (this.isWechat) {
            const v = wx.getStorageSync(key);
            return v === '' || v === undefined ? null : v;
        }
        if (typeof localStorage !== 'undefined') {
            return localStorage.getItem(key);
        }
        return null;
    }

    static storageSet(key: string, value: string): void {
        if (this.isWechat) {
            wx.setStorageSync(key, value);
        } else if (typeof localStorage !== 'undefined') {
            localStorage.setItem(key, value);
        }
    }

    static storageRemove(key: string): void {
        if (this.isWechat) {
            wx.removeStorageSync(key);
        } else if (typeof localStorage !== 'undefined') {
            localStorage.removeItem(key);
        }
    }

    static onShow(cb: () => void): void {
        if (this.isWechat) wx.onShow(cb);
    }

    static onHide(cb: () => void): void {
        if (this.isWechat) wx.onHide(cb);
    }
}
