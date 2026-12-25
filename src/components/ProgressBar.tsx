interface ProgressBarProps {
  value: number;
  label: string;
  tone?: 'primary' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-2',
  md: 'h-2.5',
  lg: 'h-3',
};

export function ProgressBar({
  value,
  label,
  tone = 'primary',
  size = 'md',
}: ProgressBarProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <progress
      value={clamped}
      max={100}
      aria-label={label}
      data-tone={tone}
      className={`bolso-progress ${SIZE_CLASSES[size]}`}
    />
  );
}
