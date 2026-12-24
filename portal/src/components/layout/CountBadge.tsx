import { badgeCount } from "@/lib/social/followRequests";
import { cn } from "@/lib/cn";

export const CountBadge = ({ count, label, className }: { count: number; label: string; className?: string }) =>
  count > 0 ? (
    <span
      className={cn(
        "rounded-full bg-primary px-2 text-xs leading-relaxed font-medium text-primary-foreground tabular-nums",
        className,
      )}
    >
      <span aria-hidden>{badgeCount(count)}</span>
      <span className="sr-only">{label}</span>
    </span>
  ) : null;
