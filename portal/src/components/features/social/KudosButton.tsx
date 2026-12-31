"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { ThumbsUpIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { useProblemMessage } from "@/hooks/useProblemToast";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/cn";
import { kudosKey, sendKudo, toggled, type KudoMode, type KudoSummary } from "@/lib/social/kudos";
import { KudosListDialog } from "./KudosListDialog";

export interface KudosButtonProps {
  ascentId: string;
  initial: KudoSummary;
  mode: KudoMode;
  signInNext?: string;
}

const useKudoToggle = (ascentId: string, initial: KudoSummary) => {
  const queryClient = useQueryClient();
  const toMessage = useProblemMessage();
  const [summary, setSummary] = useState(initial);
  const [failure, setFailure] = useState("");
  const confirmed = useRef(initial);

  const mutation = useMutation<void, Error, KudoSummary>({
    scope: { id: `kudo-${ascentId}` },
    mutationFn: (next) => sendKudo(ascentId, next.hasKudoed),
    onMutate: (next) => {
      setFailure("");
      setSummary(next);
    },
    onSuccess: (_result, next) => {
      confirmed.current = next;
    },
    onError: (error) => {
      setSummary(confirmed.current);
      setFailure(toMessage(error));
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: kudosKey(ascentId) }),
  });

  return { summary, failure, toggle: () => mutation.mutate(toggled(summary)) };
};

const ToggleControl = ({
  mode,
  pressed,
  signInNext,
  onToggle,
}: {
  mode: KudoMode;
  pressed: boolean;
  signInNext?: string;
  onToggle: () => void;
}) => {
  const t = useTranslations("social.kudos");
  const icon = <ThumbsUpIcon aria-hidden className={cn(pressed && "fill-current")} />;

  if (mode === "anonymous") {
    return (
      <Button asChild variant="outline" size="sm" className="min-h-11">
        <Link href={{ pathname: "/login", query: { next: signInNext ?? "/" } }} aria-label={t("signIn")}>
          {icon}
          {t("action")}
        </Link>
      </Button>
    );
  }

  return (
    <Button
      variant={pressed ? "primary" : "outline"}
      size="sm"
      className="min-h-11"
      aria-pressed={pressed}
      aria-label={t("toggleLabel")}
      disabled={mode === "own"}
      title={mode === "own" ? t("ownHint") : undefined}
      onClick={onToggle}
    >
      {icon}
      {t("action")}
    </Button>
  );
};

export const KudosButton = ({ ascentId, initial, mode, signInNext }: KudosButtonProps) => {
  const t = useTranslations("social.kudos");
  const failureId = useId();
  const [listOpen, setListOpen] = useState(false);
  const { summary, failure, toggle } = useKudoToggle(ascentId, initial);

  return (
    <div className="flex flex-col gap-1">
      <div className="flex flex-wrap items-center gap-2">
        <ToggleControl mode={mode} pressed={summary.hasKudoed} signInNext={signInNext} onToggle={toggle} />
        <Button
          variant="link"
          size="sm"
          className="min-h-11 px-1"
          disabled={summary.count === 0}
          onClick={() => setListOpen(true)}
        >
          {t("count", { count: summary.count })}
        </Button>
      </div>
      <p id={failureId} aria-live="polite" className="text-sm leading-relaxed text-destructive empty:hidden">
        {failure}
      </p>
      <KudosListDialog ascentId={ascentId} open={listOpen} onOpenChange={setListOpen} />
    </div>
  );
};
