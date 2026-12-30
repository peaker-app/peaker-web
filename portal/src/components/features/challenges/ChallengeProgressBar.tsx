import { useTranslations } from "next-intl";

export interface ChallengeProgressBarProps {
  progress: number;
  target: number;
  label: string;
}

export const ChallengeProgressBar = ({ progress, target, label }: ChallengeProgressBarProps) => {
  const t = useTranslations("challenges.card");
  const reached = Math.min(progress, target);
  const text = t("progress", { progress, target });

  return (
    <div className="flex flex-col gap-1">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={target}
        aria-valuenow={reached}
        aria-valuetext={text}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className="h-full rounded-full bg-primary" style={{ width: `${(reached / target) * 100}%` }} />
      </div>
      <span className="text-sm leading-relaxed text-muted-foreground tabular-nums">{text}</span>
    </div>
  );
};
