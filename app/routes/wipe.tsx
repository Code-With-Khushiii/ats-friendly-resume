import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { usePuterStore } from "~/lib/puter";

const WipeApp = () => {
    const { auth, isLoading, error, clearError, fs, ai, kv } = usePuterStore();
    const navigate = useNavigate();
    const [files, setFiles] = useState<FSItem[]>([]);

    const loadFiles = async () => {
        const files = (await fs.readDir("./")) as FSItem[];
        setFiles(files);
    };

    useEffect(() => {
        loadFiles();
    }, []);

    useEffect(() => {
        if (!isLoading && !auth.isAuthenticated) {
            navigate("/auth?next=/wipe");
        }
    }, [isLoading]);

    const handleDelete = async () => {
        files.forEach(async (file) => {
            await fs.delete(file.path);
        });
        await kv.flush();
        loadFiles();
    };

    if (isLoading) {
        return <main className="site-shell"><div className="surface-card mx-auto max-w-3xl p-8">Loading...</div></main>;
    }

    if (error) {
        return <main className="site-shell"><div className="surface-card mx-auto max-w-3xl p-8">Error {error}</div></main>;
    }

    return (
        <main className="site-shell">
            <div className="surface-card mx-auto flex max-w-3xl flex-col gap-6 p-8">
            <div className="text-sm uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">Maintenance</div>
            <h1 className="text-4xl">App data reset</h1>
            <p className="text-base text-[var(--color-brand-ink)]">Authenticated as: {auth.user?.username}</p>
            <div className="text-lg font-semibold text-[var(--color-brand-ink-deep)]">Existing files</div>
            <div className="flex flex-col gap-4">
                {files.map((file) => (
                    <div key={file.id} className="metric-row">
                        <p>{file.name}</p>
                    </div>
                ))}
            </div>
            <div>
                <button
                    className="primary-button max-w-xs"
                    onClick={() => handleDelete()}
                >
                    Wipe App Data
                </button>
            </div>
        </div>
        </main>
    );
};

export default WipeApp;
