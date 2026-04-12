import {usePuterStore} from "~/lib/puter";
import {useEffect} from "react";
import {useLocation, useNavigate} from "react-router";

export const meta = () => ([
    { title: 'resumeEditor | Auth' },
    { name: 'description', content: 'Log into your account' },
])

const Auth = () => {
    const { isLoading, auth } = usePuterStore();
    const location = useLocation();
    const params = new URLSearchParams(location.search);
    const next = params.get('next') || '/';
    const navigate = useNavigate();

    useEffect(() => {
        if(auth.isAuthenticated) navigate(next);
    }, [auth.isAuthenticated, next])

    return (
        <main className="site-shell flex items-center justify-center">
            <div className="auth-layout animate-soft-rise">
                <section className="auth-panel">
                    <div>
                        <span className="eyebrow !border-white/10 !bg-white/10 !text-white/80">Secure local workspace</span>
                        <h1 className="mt-6 text-white">Professional resume review, organized in one focused dashboard.</h1>
                        <p className="mt-5 text-lg leading-8 text-white/76">
                            Keep your files in this browser workspace, generate clean ATS reports, and return to saved analyses without sending your resume through extra tools.
                        </p>
                    </div>
                    <div className="grid gap-4">
                        <div className="rounded-[1.4rem] border border-white/10 bg-white/8 p-4">
                            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Private by default</p>
                            <p className="mt-2 text-sm leading-6 text-white/78">Your resume files and review data stay tied to this local workspace flow.</p>
                        </div>
                        <div className="rounded-[1.4rem] border border-white/10 bg-white/8 p-4">
                            <p className="text-sm font-semibold uppercase tracking-[0.18em] text-white/70">Built for iteration</p>
                            <p className="mt-2 text-sm leading-6 text-white/78">Compare revisions, revisit old reports, and keep each application more deliberate.</p>
                        </div>
                    </div>
                </section>
                <section className="auth-content">
                    <div className="flex flex-col gap-4">
                        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">Access your workspace</p>
                        <h2 className="text-4xl">Continue to resumeEditor</h2>
                        <p className="text-base leading-7 text-[var(--color-brand-ink)]">
                            Sign in once to open your saved reviews, upload new resumes, and keep the experience consistent across sessions.
                        </p>
                    </div>
                    <div>
                        {isLoading ? (
                            <button className="auth-button animate-pulse">
                                <p>Preparing app...</p>
                            </button>
                        ) : (
                            <>
                                {auth.isAuthenticated ? (
                                    <button className="auth-button" onClick={() => navigate(next)}>
                                        <p>Open Dashboard</p>
                                    </button>
                                ) : (
                                    <button className="auth-button" onClick={auth.signIn}>
                                        <p>Start Review</p>
                                    </button>
                                )}
                            </>
                        )}
                    </div>
                </section>
            </div>
        </main>
    )
}

export default Auth
