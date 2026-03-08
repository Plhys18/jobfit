import type { FitClassification } from '../../types';

interface FitScoreBadgeProps {
  score: number;
  classification: FitClassification;
  size?: 'sm' | 'lg';
}

const classificationColors: Record<FitClassification, string> = {
  strong_fit: 'text-green-600 border-green-300 bg-green-50',
  fit: 'text-blue-600 border-blue-300 bg-blue-50',
  possible: 'text-amber-600 border-amber-300 bg-amber-50',
  weak: 'text-orange-600 border-orange-300 bg-orange-50',
  poor: 'text-red-600 border-red-300 bg-red-50',
};

const classificationLabels: Record<FitClassification, string> = {
  strong_fit: 'Strong Fit',
  fit: 'Good Fit',
  possible: 'Possible Fit',
  weak: 'Weak Fit',
  poor: 'Poor Fit',
};

export function FitScoreBadge({ score, classification, size = 'lg' }: FitScoreBadgeProps) {
  const colorClass = classificationColors[classification];

  if (size === 'sm') {
    return (
      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-sm font-semibold ${colorClass}`}>
        {score}%
      </span>
    );
  }

  return (
    <div className={`flex flex-col items-center p-6 rounded-2xl border-2 ${colorClass}`}>
      <div className="text-5xl font-bold">{score}</div>
      <div className="text-sm font-medium mt-1">/ 100</div>
      <div className="text-base font-semibold mt-2">
        {classificationLabels[classification]}
      </div>
    </div>
  );
}
