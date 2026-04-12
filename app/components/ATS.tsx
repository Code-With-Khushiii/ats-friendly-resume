import React from 'react'

interface Suggestion {
  type: "good" | "improve";
  tip: string;
}

interface ATSProps {
  score: number;
  suggestions: Suggestion[];
}

const ATS: React.FC<ATSProps> = ({ score, suggestions }) => {
  // Determine background gradient based on score
  const gradientClass = score > 69
    ? 'from-[rgba(140,199,196,0.28)]'
    : score > 49
      ? 'from-[rgba(255,224,191,0.58)]'
      : 'from-[rgba(219,26,26,0.12)]';

  // Determine icon based on score
  const iconSrc = score > 69
    ? '/icons/ats-good.svg'
    : score > 49
      ? '/icons/ats-warning.svg'
      : '/icons/ats-bad.svg';

  // Determine subtitle based on score
  const subtitle = score > 69
    ? 'Strong foundation'
    : score > 49
      ? 'Promising, but uneven'
      : 'Needs improvement';

  return (
    <div className={`surface-card w-full bg-gradient-to-b ${gradientClass} to-white p-6 md:p-8`}>
      <div className="mb-6 flex items-center gap-4">
        <img src={iconSrc} alt="ATS Score Icon" className="w-12 h-12" />
        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.2em] text-[var(--color-brand-ink)]">ATS compatibility</p>
          <h2 className="text-2xl font-bold">ATS score: {score}/100</h2>
        </div>
      </div>

      <div className="mb-6">
        <h3 className="text-xl font-semibold mb-2">{subtitle}</h3>
        <p className="mb-4 text-[var(--color-brand-ink)]">
          This score represents how well your resume is likely to perform in Applicant Tracking Systems used by employers.
        </p>

        <div className="space-y-3">
          {suggestions.map((suggestion, index) => (
            <div key={index} className="tip-card flex items-start gap-3 border-[rgba(44,104,123,0.12)] bg-white/70">
              <img
                src={suggestion.type === "good" ? "/icons/check.svg" : "/icons/warning.svg"}
                alt={suggestion.type === "good" ? "Check" : "Warning"}
                className="w-5 h-5 mt-1"
              />
              <p className={suggestion.type === "good" ? "text-[var(--color-brand-success-text)]" : "text-[var(--color-brand-warn-text)]"}>
                {suggestion.tip}
              </p>
            </div>
          ))}
        </div>
      </div>

      <p className="border-t border-[rgba(44,104,123,0.12)] pt-4 text-sm italic text-[var(--color-brand-ink)]">
        Keep refining the wording, hierarchy, and targeted keywords to improve your chances of clearing automated screening and reaching recruiters faster.
      </p>
    </div>
  )
}

export default ATS
