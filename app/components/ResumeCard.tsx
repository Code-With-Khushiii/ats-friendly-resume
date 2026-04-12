import {Link} from "react-router";
import ScoreCircle from "~/components/ScoreCircle";
import {useEffect, useState} from "react";
import {usePuterStore} from "~/lib/puter";

const ResumeCard = ({ resume: { id, companyName, jobTitle, feedback, imagePath } }: { resume: Resume }) => {
    const { fs } = usePuterStore();
    const [resumeUrl, setResumeUrl] = useState('');

    useEffect(() => {
        if(!imagePath) return;

        const loadResume = async () => {
            const blob = await fs.read(imagePath);
            if(!blob) return;
            let url = URL.createObjectURL(blob);
            setResumeUrl(url);
        }

        loadResume();
    }, [imagePath]);

    return (
        <Link to={`/resume/${id}`} className="resume-card animate-soft-rise">
            <div className="resume-card-header">
                <div className="flex flex-col gap-2">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">Saved analysis</p>
                    {companyName && <h2 className="break-words !text-[var(--color-brand-ink-deep)] font-bold">{companyName}</h2>}
                    {jobTitle && <h3 className="text-lg break-words text-[var(--color-brand-ink)]">{jobTitle}</h3>}
                    {!companyName && !jobTitle && <h2 className="!text-[var(--color-brand-ink-deep)] font-bold">Resume</h2>}
                </div>
                <div className="flex-shrink-0">
                    <ScoreCircle score={feedback.overallScore} />
                </div>
            </div>
            {resumeUrl && (
                <div className="gradient-border">
                    <div className="w-full h-full">
                        <img
                            src={resumeUrl}
                            alt="resume"
                            className="w-full h-[350px] rounded-[calc(2rem-1px)] object-cover object-top"
                        />
                    </div>
                </div>
                )}
            {!resumeUrl && (
                <div className="gradient-border">
                    <div className="flex h-[350px] w-full items-center justify-center rounded-[calc(2rem-1px)] bg-white/80 px-6 text-center text-sm text-[var(--color-brand-ink)] max-sm:h-[200px]">
                        Preview is being prepared. Open the review to see the PDF immediately.
                    </div>
                </div>
            )}
            <div className="mt-auto flex items-center justify-between border-t border-[rgba(44,104,123,0.12)] pt-4">
                <div>
                    <p className="text-sm font-semibold text-[var(--color-brand-ink-deep)]">Open full report</p>
                    <p className="text-xs uppercase tracking-[0.14em] text-[var(--color-brand-ink)]">Review score, ATS fit, and category details</p>
                </div>
                <span className="text-sm font-semibold uppercase tracking-[0.12em] text-[var(--color-brand-red)]">View</span>
            </div>
        </Link>
    )
}
export default ResumeCard
