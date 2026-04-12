interface ScoreBadgeProps {
  score: number;
}

const ScoreBadge: React.FC<ScoreBadgeProps> = ({ score }) => {
  let badgeColor = '';
  let badgeText = '';

  if (score > 70) {
    badgeColor = 'bg-[var(--color-brand-success-bg)] text-[var(--color-brand-success-text)]';
    badgeText = 'Strong';
  } else if (score > 49) {
    badgeColor = 'bg-[var(--color-brand-warn-bg)] text-[var(--color-brand-warn-text)]';
    badgeText = 'Good Start';
  } else {
    badgeColor = 'bg-[var(--color-brand-danger-bg)] text-[var(--color-brand-danger-text)]';
    badgeText = 'Needs Work';
  }

  return (
    <div className={`score-badge ${badgeColor}`}>
      <p className="text-sm font-medium">{badgeText}</p>
    </div>
  );
};

export default ScoreBadge;
