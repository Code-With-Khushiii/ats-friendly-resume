import {Link, useNavigate, useParams} from "react-router";
import {useEffect, useState} from "react";
import {usePuterStore} from "~/lib/puter";
import Summary from "~/components/Summary";
import ATS from "~/components/ATS";
import Details from "~/components/Details";

export const meta = () => ([
    { title: 'resumeEditor | Review ' },
    { name: 'description', content: 'Detailed overview of your resume' },
])

const Resume = () => {
    const { auth, isLoading, fs, kv } = usePuterStore();
    const { id } = useParams();
    const [imageUrl, setImageUrl] = useState('');
    const [resumeUrl, setResumeUrl] = useState('');
    const [feedback, setFeedback] = useState<Feedback | null>(null);
    const navigate = useNavigate();

    useEffect(() => {
        if(!isLoading && !auth.isAuthenticated) navigate(`/auth?next=/resume/${id}`);
    }, [isLoading])

    useEffect(() => {
        const loadResume = async () => {
            const resume = await kv.get(`resume:${id}`);

            if(!resume) return;

            const data = JSON.parse(resume);

            const resumeBlob = await fs.read(data.resumePath);
            if(!resumeBlob) return;

            const pdfBlob = new Blob([resumeBlob], { type: 'application/pdf' });
            const resumeUrl = URL.createObjectURL(pdfBlob);
            setResumeUrl(resumeUrl);
            setFeedback(data.feedback);

            if(data.imagePath) {
                const imageBlob = await fs.read(data.imagePath);
                if(imageBlob) {
                    const imageUrl = URL.createObjectURL(imageBlob);
                    setImageUrl(imageUrl);
                }
            }
        }

        loadResume();
    }, [id]);

    return (
        <main className="site-shell">
            <nav className="resume-nav">
                <div className="resume-nav-inner">
                    <Link to="/" className="back-button">
                        <img src="/icons/back.svg" alt="logo" className="w-2.5 h-2.5" />
                        <span>Back to Dashboard</span>
                    </Link>
                    <div className="hidden rounded-full border border-[rgba(44,104,123,0.12)] bg-white/80 px-4 py-2 text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-brand-ink)] sm:block">
                        Detailed report
                    </div>
                </div>
            </nav>
            <div className="feedback-layout">
                <section className="feedback-section feedback-sticky">
                    <div className="surface-card p-6 md:p-8">
                        <p className="text-sm font-semibold uppercase tracking-[0.22em] text-[var(--color-brand-ink)]">Resume preview</p>
                        <h2 className="mt-3 text-3xl">Original submission</h2>
                    </div>
                    {imageUrl && resumeUrl && (
                        <div className="gradient-border animate-soft-rise">
                            <a href={resumeUrl} target="_blank" rel="noopener noreferrer">
                                <img
                                    src={imageUrl}
                                    className="w-full max-h-[78vh] object-contain rounded-[calc(2rem-1px)] bg-white"
                                    title="resume"
                                />
                            </a>
                        </div>
                    )}
                    {!imageUrl && resumeUrl && (
                        <div className="gradient-border animate-soft-rise">
                            <iframe
                                src={resumeUrl}
                                title="resume pdf preview"
                                className="w-full min-h-[78vh] rounded-[calc(2rem-1px)] bg-white"
                            />
                        </div>
                    )}
                    {resumeUrl && (
                        <a
                            href={resumeUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="secondary-button w-fit"
                        >
                            Open PDF in New Tab
                        </a>
                    )}
                </section>
                <section className="feedback-section">
                    <div className="surface-card p-6 md:p-8">
                        <span className="eyebrow">Feedback report</span>
                        <h2 className="mt-4 text-4xl">Resume review</h2>
                        <p className="mt-3 text-base leading-7 text-[var(--color-brand-ink)]">Use this report to tighten relevance, improve ATS readability, and make the document easier for recruiters to trust quickly.</p>
                    </div>
                    {feedback ? (
                        <div className="flex flex-col gap-6 animate-soft-rise">
                            <Summary feedback={feedback} />
                            <ATS score={feedback.ATS.score || 0} suggestions={feedback.ATS.tips || []} />
                            <Details feedback={feedback} />
                        </div>
                    ) : (
                        <div className="status-panel items-center">
                            <img src="/images/resume-scan-2.gif" className="w-full max-w-md" />
                            <p className="text-sm uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">Loading review</p>
                        </div>
                    )}
                </section>
            </div>
        </main>
    )
}
export default Resume
