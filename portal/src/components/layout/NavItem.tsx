import type { ComponentType, ReactNode } from "react";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";

export interface NavItemProps {
  href: string;
  label: string;
  Icon: ComponentType<{ className?: string }>;
  active: boolean;
  badge?: ReactNode;
  onNavigate?: () => void;
}

export const NavItem = ({ href, label, Icon, active, badge, onNavigate }: NavItemProps) => (
  <Link
    href={href}
    onClick={onNavigate}
    aria-current={active ? "page" : undefined}
    className={cn(
      "flex min-h-11 items-center gap-3 rounded-md px-3 py-2 text-sm",
      active ? "bg-accent text-accent-foreground font-medium" : "hover:bg-accent/60",
    )}
  >
    <Icon aria-hidden className="size-4 shrink-0" />
    {label}
    {badge}
  </Link>
);
