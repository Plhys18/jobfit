import type { ApplicationStatus } from '../../types';

const statusConfig: Record<ApplicationStatus, { label: string; color: string }> = {
  saved: { label: 'Saved', color: 'bg-gray-100 text-gray-700' },
  applied: { label: 'Applied', color: 'bg-blue-100 text-blue-700' },
  phone_screen: { label: 'Phone Screen', color: 'bg-purple-100 text-purple-700' },
  interview: { label: 'Interview', color: 'bg-amber-100 text-amber-700' },
  offer: { label: 'Offer', color: 'bg-green-100 text-green-700' },
  rejected: { label: 'Rejected', color: 'bg-red-100 text-red-700' },
  withdrawn: { label: 'Withdrawn', color: 'bg-gray-100 text-gray-500' },
};

interface StatusBadgeProps {
  status: ApplicationStatus;
  size?: 'sm' | 'md';
}

export function StatusBadge({ status, size = 'sm' }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.saved;

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium ${config.color} ${
        size === 'sm' ? 'px-2 py-0.5 text-xs' : 'px-3 py-1 text-sm'
      }`}
    >
      {config.label}
    </span>
  );
}
