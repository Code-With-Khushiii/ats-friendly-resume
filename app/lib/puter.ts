import { create } from "zustand";
import {
    localChat,
    localCheckAuthStatus,
    localDelete,
    localDeleteKV,
    localFeedback,
    localFlushKV,
    localGetKV,
    localGetUser,
    localImg2Txt,
    localListKV,
    localRead,
    localReaddir,
    localSetKV,
    localUpload,
} from "./local-mode";

interface PuterStore {
    isLoading: boolean;
    error: string | null;
    puterReady: boolean;
    auth: {
        user: PuterUser | null;
        isAuthenticated: boolean;
        signIn: () => Promise<void>;
        signOut: () => Promise<void>;
        refreshUser: () => Promise<void>;
        checkAuthStatus: () => Promise<boolean>;
        getUser: () => PuterUser | null;
    };
    fs: {
        write: (
            path: string,
            data: string | File | Blob
        ) => Promise<File | undefined>;
        read: (path: string) => Promise<Blob | undefined>;
        upload: (file: File[] | Blob[]) => Promise<FSItem | undefined>;
        delete: (path: string) => Promise<void>;
        readDir: (path: string) => Promise<FSItem[] | undefined>;
    };
    ai: {
        chat: (
            prompt: string | ChatMessage[],
            imageURL?: string | PuterChatOptions,
            testMode?: boolean,
            options?: PuterChatOptions
        ) => Promise<AIResponse | undefined>;
        feedback: (
            path: string,
            message: string
        ) => Promise<AIResponse | undefined>;
        img2txt: (
            image: string | File | Blob,
            testMode?: boolean
        ) => Promise<string | undefined>;
    };
    kv: {
        get: (key: string) => Promise<string | null | undefined>;
        set: (key: string, value: string) => Promise<boolean | undefined>;
        delete: (key: string) => Promise<boolean | undefined>;
        list: (
            pattern: string,
            returnValues?: boolean
        ) => Promise<string[] | KVItem[] | undefined>;
        flush: () => Promise<boolean | undefined>;
    };
    init: () => void;
    clearError: () => void;
}

export const usePuterStore = create<PuterStore>((set, get) => {
    const setError = (msg: string) => set({ error: msg, isLoading: false });

    const checkAuthStatus = async () => {
        try {
            const isAuthenticated = await localCheckAuthStatus();
            const user = await localGetUser();
            set({
                isLoading: false,
                puterReady: true,
                error: null,
                auth: {
                    ...get().auth,
                    user,
                    isAuthenticated,
                    getUser: () => user,
                },
            });
            return isAuthenticated;
        } catch (error) {
            setError(error instanceof Error ? error.message : "Failed to start local mode");
            return false;
        }
    };

    const signIn = async () => {
        await checkAuthStatus();
    };

    const signOut = async () => {
        set({
            auth: {
                ...get().auth,
                user: await localGetUser(),
                isAuthenticated: true,
                getUser: () => get().auth.user,
            },
        });
    };

    const refreshUser = async () => {
        const user = await localGetUser();
        set({
            auth: {
                ...get().auth,
                user,
                isAuthenticated: true,
                getUser: () => user,
            },
        });
    };

    const init = () => {
        void checkAuthStatus();
    };

    const upload = async (files: File[] | Blob[]) => {
        try {
            set({ error: null });
            return await localUpload(files);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Upload failed");
            return undefined;
        }
    };

    const readFile = async (path: string) => {
        try {
            return await localRead(path);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Read failed");
            return undefined;
        }
    };

    const readDir = async () => {
        try {
            return await localReaddir();
        } catch (error) {
            setError(error instanceof Error ? error.message : "Read directory failed");
            return undefined;
        }
    };

    const deleteFile = async (path: string) => {
        try {
            await localDelete(path);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Delete failed");
        }
    };

    const write = async (_path: string, data: string | File | Blob) => {
        if (typeof data === "string") {
            return undefined;
        }
        return upload([data]) as Promise<File | undefined>;
    };

    const chat = async (prompt: string | ChatMessage[]) => {
        try {
            return await localChat(prompt);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Chat failed");
            return undefined;
        }
    };

    const feedback = async (path: string, message: string) => {
        try {
            return await localFeedback(path, message);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Analysis failed");
            return undefined;
        }
    };

    const img2txt = async (image: string | File | Blob) => {
        try {
            return await localImg2Txt(image);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Image conversion failed");
            return undefined;
        }
    };

    const getKV = async (key: string) => {
        try {
            return await localGetKV(key);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Load failed");
            return undefined;
        }
    };

    const setKV = async (key: string, value: string) => {
        try {
            return await localSetKV(key, value);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Save failed");
            return undefined;
        }
    };

    const deleteKV = async (key: string) => {
        try {
            return await localDeleteKV(key);
        } catch (error) {
            setError(error instanceof Error ? error.message : "Delete failed");
            return undefined;
        }
    };

    const listKV = async (pattern: string, returnValues = false) => {
        try {
            return await localListKV(pattern, returnValues);
        } catch (error) {
            setError(error instanceof Error ? error.message : "List failed");
            return undefined;
        }
    };

    const flushKV = async () => {
        try {
            return await localFlushKV();
        } catch (error) {
            setError(error instanceof Error ? error.message : "Clear failed");
            return undefined;
        }
    };

    return {
        isLoading: false,
        error: null,
        puterReady: true,
        auth: {
            user: { uuid: "local-user", username: "Local User" },
            isAuthenticated: true,
            signIn,
            signOut,
            refreshUser,
            checkAuthStatus,
            getUser: () => get().auth.user,
        },
        fs: {
            write,
            read: readFile,
            readDir,
            upload,
            delete: deleteFile,
        },
        ai: {
            chat: (prompt) => chat(prompt),
            feedback,
            img2txt,
        },
        kv: {
            get: getKV,
            set: setKV,
            delete: deleteKV,
            list: listKV,
            flush: flushKV,
        },
        init,
        clearError: () => set({ error: null }),
    };
});
