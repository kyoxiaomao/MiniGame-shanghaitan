export type EntryMode = 'new' | 'continue';

export interface EntryPayload {
    mode: EntryMode;
}

export const Entry = {
    payload: null as EntryPayload | null,
};
