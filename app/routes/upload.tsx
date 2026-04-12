import {type FormEvent, useEffect, useState} from 'react'
import Navbar from "~/components/Navbar";
import FileUploader from "~/components/FileUploader";
import {usePuterStore} from "~/lib/puter";
import {useNavigate} from "react-router";
import {convertPdfToImage} from "~/lib/pdf2img";
import {generateUUID} from "~/lib/utils";
import {prepareInstructions} from "../../constants";

const extractFeedbackText = (response: AIResponse): string | null => {
    const content = response?.message?.content;

    if (typeof content === "string") return content;

    if (Array.isArray(content)) {
        const textParts = content
            .map((item: unknown) => {
                if (typeof item === "string") return item;
                if (item && typeof item === "object" && "text" in item) {
                    const text = (item as { text?: unknown }).text;
                    return typeof text === "string" ? text : "";
                }
                return "";
            })
            .filter(Boolean);

        return textParts.length > 0 ? textParts.join("\n") : null;
    }

    if (content && typeof content === "object" && "text" in content) {
        const text = (content as { text?: unknown }).text;
        return typeof text === "string" ? text : null;
    }

    return null;
};

const Upload = () => {
    const { auth, isLoading, puterReady, error, fs, ai, kv } = usePuterStore();
    const navigate = useNavigate();
    const [isProcessing, setIsProcessing] = useState(false);
    const [statusText, setStatusText] = useState('');
    const [file, setFile] = useState<File | null>(null);

    useEffect(() => {
        if(puterReady && !isLoading && !auth.isAuthenticated) {
            navigate('/auth?next=/upload');
        }
    }, [puterReady, isLoading, auth.isAuthenticated, navigate]);

    const handleFileSelect = (file: File | null) => {
        setFile(file)
    }

    const savePreviewImage = async (resumeId: string, sourceFile: File) => {
        const imageFile = await convertPdfToImage(sourceFile);
        if(!imageFile.file) return;

        const uploadedImage = await fs.upload([imageFile.file]);
        if(!uploadedImage) return;

        const savedResume = await kv.get(`resume:${resumeId}`);
        if(!savedResume) return;

        const parsedResume = JSON.parse(savedResume);
        parsedResume.imagePath = uploadedImage.path;
        await kv.set(`resume:${resumeId}`, JSON.stringify(parsedResume));
    }

    const handleAnalyze = async ({ companyName, jobTitle, jobDescription, file }: { companyName: string, jobTitle: string, jobDescription: string, file: File  }) => {
        try {
            if(!puterReady) {
                setStatusText('Waiting for Puter to finish loading...');
                return;
            }

            if(!auth.isAuthenticated) {
                setStatusText('Please sign in before uploading your resume.');
                navigate('/auth?next=/upload');
                return;
            }

            setIsProcessing(true);

            setStatusText('Uploading the file...');
            const uploadedFile = await fs.upload([file]);
            if(!uploadedFile) return setStatusText('Error: Failed to upload file');

            const uuid = generateUUID();
            const data: {
                id: string;
                resumePath: string;
                imagePath: string;
                companyName: string;
                jobTitle: string;
                jobDescription: string;
                feedback: Feedback | string;
            } = {
                id: uuid,
                resumePath: uploadedFile.path,
                imagePath: '',
                companyName, jobTitle, jobDescription,
                feedback: '',
            }

            setStatusText('Analyzing...');
            const [_, feedback] = await Promise.all([
                kv.set(`resume:${uuid}`, JSON.stringify(data)),
                ai.feedback(
                    uploadedFile.path,
                    prepareInstructions({ jobTitle, jobDescription })
                )
            ]);
            if (!feedback) return setStatusText('Error: Failed to analyze resume');

            const feedbackText = extractFeedbackText(feedback);
            if (!feedbackText) {
                return setStatusText('Error: AI returned an unexpected response format');
            }

            data.feedback = JSON.parse(feedbackText);
            await kv.set(`resume:${uuid}`, JSON.stringify(data));
            void savePreviewImage(uuid, file);
            setStatusText('Analysis complete, redirecting...');
            navigate(`/resume/${uuid}`);
        } catch (error) {
            const message =
                error instanceof Error
                    ? error.message
                    : typeof error === 'string'
                        ? error
                        : 'Something went wrong while uploading or analyzing your resume';
            setStatusText(`Error: ${message}`);
            setIsProcessing(false);
        }
    }

    const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        if(isProcessing || !puterReady || isLoading || !auth.isAuthenticated) return;

        const form = e.currentTarget.closest('form');
        if(!form) return;
        const formData = new FormData(form);

        const companyName = formData.get('company-name') as string;
        const jobTitle = formData.get('job-title') as string;
        const jobDescription = formData.get('job-description') as string;

        if(!file) return;

        handleAnalyze({ companyName, jobTitle, jobDescription, file });
    }

    return (
        <main className="site-shell">
            <Navbar />

            <section className="main-section">
                <div className="hero-grid">
                    <div className="hero-card flex flex-col gap-6 animate-soft-rise">
                        <span className="eyebrow">Submission workspace</span>
                        <h1>Turn a job description and your resume into a cleaner, more credible application package.</h1>
                        <p className="text-lg leading-8 text-[var(--color-brand-ink)]">
                            Add the target role, paste the job description, and upload a PDF. The system will score the resume and surface practical improvement tips.
                        </p>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <div className="metric-row">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-brand-ink)]">Review type</p>
                                    <p className="mt-2 text-lg font-semibold text-[var(--color-brand-ink-deep)]">ATS + quality audit</p>
                                </div>
                            </div>
                            <div className="metric-row">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[var(--color-brand-ink)]">Recommended input</p>
                                    <p className="mt-2 text-lg font-semibold text-[var(--color-brand-ink-deep)]">Role-focused PDF resume</p>
                                </div>
                            </div>
                        </div>
                        {isProcessing ? (
                            <div className="status-panel items-center text-center">
                                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-brand-red)]">Analysis in progress</p>
                                <h2 className="text-2xl">{statusText}</h2>
                                <img src="/images/resume-scan.gif" className="w-full max-w-md" />
                            </div>
                        ) : (
                            <div className="hero-panel">
                                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/70">What you get</p>
                                <div className="mt-4 space-y-4">
                                    <div className="rounded-[1.4rem] border border-white/10 bg-white/8 px-4 py-4">
                                        <p className="text-lg font-semibold text-white">Score with context</p>
                                        <p className="mt-2 text-sm leading-6 text-white/75">See an overall rating plus category-level performance for tone, content, structure, and skills.</p>
                                    </div>
                                    <div className="rounded-[1.4rem] border border-white/10 bg-white/8 px-4 py-4">
                                        <p className="text-lg font-semibold text-white">ATS-specific guidance</p>
                                        <p className="mt-2 text-sm leading-6 text-white/75">Spot keyword, formatting, and hierarchy issues that could block screening systems.</p>
                                    </div>
                                    <div className="rounded-[1.4rem] border border-white/10 bg-white/8 px-4 py-4">
                                        <p className="text-lg font-semibold text-white">Actionable edit notes</p>
                                        <p className="mt-2 text-sm leading-6 text-white/75">Turn the analysis into concrete resume improvements instead of vague advice.</p>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="gradient-border animate-soft-rise">
                        <div className="surface-card p-8 md:p-10">
                            {!isProcessing && error && (
                                <p className="mb-4 rounded-2xl bg-[var(--color-brand-danger-bg)] px-4 py-3 text-sm text-[var(--color-brand-danger-text)]">{error}</p>
                            )}
                            {!isProcessing && puterReady && !isLoading && !auth.isAuthenticated && (
                                <p className="mb-4 rounded-2xl bg-[var(--color-brand-warn-bg)] px-4 py-3 text-sm text-[var(--color-brand-warn-text)]">
                                    Sign in to Puter before uploading a resume.
                                </p>
                            )}
                            {!isProcessing && (
                                <form id="upload-form" onSubmit={handleSubmit}>
                                    <div className="form-div">
                                        <label htmlFor="company-name">Company Name</label>
                                        <input type="text" name="company-name" placeholder="Example: Stripe" id="company-name" />
                                    </div>
                                    <div className="form-div">
                                        <label htmlFor="job-title">Job Title</label>
                                        <input type="text" name="job-title" placeholder="Example: Product Designer" id="job-title" />
                                    </div>
                                    <div className="form-div">
                                        <label htmlFor="job-description">Job Description</label>
                                        <textarea rows={7} name="job-description" placeholder="Paste the role summary, responsibilities, and required skills." id="job-description" />
                                    </div>

                                    <div className="form-div">
                                        <label htmlFor="uploader">Upload Resume</label>
                                        <FileUploader onFileSelect={handleFileSelect} />
                                    </div>

                                    <button
                                        className="primary-button mt-2"
                                        type="submit"
                                        disabled={isProcessing || !puterReady || isLoading || !auth.isAuthenticated || !file}
                                    >
                                        {!puterReady || isLoading
                                            ? 'Loading Puter...'
                                            : !auth.isAuthenticated
                                                ? 'Sign in to Upload'
                                                : !file
                                                    ? 'Select a PDF First'
                                                    : 'Analyze Resume'}
                                    </button>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            </section>
        </main>
    )
}
export default Upload
