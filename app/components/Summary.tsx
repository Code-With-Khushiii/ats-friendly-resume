import ScoreGauge from "~/components/ScoreGauge";
import ScoreBadge from "~/components/ScoreBadge";

const Category = ({ title, score }: { title: string, score: number }) => {
    const textColor = score > 70 ? 'text-[var(--color-brand-success-text)]'
            : score > 49
        ? 'text-[var(--color-brand-warn-text)]' : 'text-[var(--color-brand-danger-text)]';

    return (
        <div className="metric-row">
            <div className="flex flex-row gap-3 items-center justify-center">
                    <p className="text-xl font-semibold text-[var(--color-brand-ink-deep)]">{title}</p>
                    <ScoreBadge score={score} />
                </div>
                <p className="text-xl font-semibold">
                    <span className={textColor}>{score}</span>/100
                </p>
        </div>
    )
}

const Summary = ({ feedback }: { feedback: Feedback }) => {
    return (
        <div className="surface-card w-full p-6 md:p-8">
            <div className="flex flex-col items-start gap-6 border-b border-[rgba(44,104,123,0.12)] pb-6 sm:flex-row sm:items-center">
                <ScoreGauge score={feedback.overallScore} />

                <div className="flex flex-col gap-2">
                    <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">Executive summary</p>
                    <h2 className="text-2xl font-bold">Your resume score</h2>
                    <p className="text-sm leading-7 text-[var(--color-brand-ink)]">
                        This score reflects how effectively your resume communicates relevance, structure, and ATS-friendly clarity.
                    </p>
                </div>
            </div>

            <div className="mt-6 flex flex-col gap-4">
                <Category title="Tone & Style" score={feedback.toneAndStyle.score} />
                <Category title="Content" score={feedback.content.score} />
                <Category title="Structure" score={feedback.structure.score} />
                <Category title="Skills" score={feedback.skills.score} />
            </div>
        </div>
    )
}
export default Summary
