"use client";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  ChevronsLeftIcon,
  ChevronsRightIcon,
} from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/cn";

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

const wideRadius = 5;
const narrowRadius = 2;
const buttonSize = "size-9";

export const pageWindow = (
  page: number,
  totalPages: number,
  radius: number,
): number[] => {
  const size = Math.min(2 * radius + 1, totalPages);
  const start = Math.min(Math.max(page - radius, 1), totalPages - size + 1);

  return Array.from({ length: size }, (_unused, index) => start + index);
};

interface StepButtonProps {
  label: string;
  target: number;
  disabled: boolean;
  onPageChange: (page: number) => void;
  children: ReactNode;
}

const StepButton = ({ label, target, disabled, onPageChange, children }: StepButtonProps) => (
  <Button
    variant="outline"
    size="icon"
    className={buttonSize}
    aria-label={label}
    disabled={disabled}
    onClick={() => onPageChange(target)}
  >
    {children}
  </Button>
);

interface PageButtonProps {
  value: number;
  current: boolean;
  onlyWide: boolean;
  onPageChange: (page: number) => void;
}

const PageButton = ({ value, current, onlyWide, onPageChange }: PageButtonProps) => {
  const t = useTranslations("common.pagination");

  return (
    <Button
      variant={current ? "primary" : "outline"}
      size="icon"
      className={cn(buttonSize, onlyWide && "hidden sm:inline-flex")}
      aria-label={t("page", { page: value })}
      aria-current={current ? "page" : undefined}
      onClick={current ? undefined : () => onPageChange(value)}
    >
      {value}
    </Button>
  );
};

export const Pagination = ({
  page,
  totalPages,
  onPageChange,
  className,
}: PaginationProps) => {
  const t = useTranslations("common.pagination");

  if (totalPages <= 1) {
    return null;
  }

  const narrow = new Set(pageWindow(page, totalPages, narrowRadius));
  const atStart = page <= 1;
  const atEnd = page >= totalPages;

  return (
    <nav
      aria-label={t("label")}
      className={cn("flex flex-col items-center gap-2", className)}
    >
      <div className="flex flex-wrap items-center justify-center gap-1">
        <StepButton label={t("first")} target={1} disabled={atStart} onPageChange={onPageChange}>
          <ChevronsLeftIcon aria-hidden className="rtl:-scale-x-100" />
        </StepButton>
        <StepButton label={t("previous")} target={page - 1} disabled={atStart} onPageChange={onPageChange}>
          <ChevronLeftIcon aria-hidden className="rtl:-scale-x-100" />
        </StepButton>
        {pageWindow(page, totalPages, wideRadius).map((value) => (
          <PageButton
            key={value}
            value={value}
            current={value === page}
            onlyWide={!narrow.has(value)}
            onPageChange={onPageChange}
          />
        ))}
        <StepButton label={t("next")} target={page + 1} disabled={atEnd} onPageChange={onPageChange}>
          <ChevronRightIcon aria-hidden className="rtl:-scale-x-100" />
        </StepButton>
        <StepButton label={t("last")} target={totalPages} disabled={atEnd} onPageChange={onPageChange}>
          <ChevronsRightIcon aria-hidden className="rtl:-scale-x-100" />
        </StepButton>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t("summary", { page, totalPages })}
      </p>
    </nav>
  );
};
