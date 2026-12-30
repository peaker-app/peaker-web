"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ActivityIcon, LogOutIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useCallback } from "react";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { useSignOut } from "@/hooks/useSignOut";
import { Link } from "@/i18n/navigation";
import { NotificationBell } from "./NotificationBell";
import type { SessionStateResponse } from "@/app/api/auth/session/route";

const sessionQueryKey = ["session"];

const fetchSession = async (): Promise<SessionStateResponse> => {
  const response = await fetch("/api/auth/session");

  return (await response.json()) as SessionStateResponse;
};

export const useSessionState = () =>
  useQuery({
    queryKey: sessionQueryKey,
    queryFn: fetchSession,
    staleTime: 60_000,
    retry: false,
  });

const requestRotation = async (): Promise<SessionStateResponse | undefined> => {
  try {
    const response = await fetch("/api/auth/session", { method: "POST" });

    return response.ok
      ? ((await response.json()) as SessionStateResponse)
      : undefined;
  } catch {
    return undefined;
  }
};

export const useRotateSession = () => {
  const queryClient = useQueryClient();

  return useCallback(async () => {
    const rotated = await requestRotation();

    if (rotated) {
      queryClient.setQueryData(sessionQueryKey, rotated);
      return;
    }

    await queryClient.invalidateQueries({ queryKey: sessionQueryKey });
  }, [queryClient]);
};

export const HeaderAuthActions = () => {
  const t = useTranslations("nav");
  const { data, isPending } = useSessionState();
  const { signOut, pending } = useSignOut();

  if (isPending) {
    return <Skeleton className="h-9 w-40" />;
  }

  if (data?.authenticated) {
    return (
      <>
        <NotificationBell />
        <Button asChild variant="outline" size="sm">
          <Link href="/dashboard">
            <ActivityIcon aria-hidden />
            {t("dashboard")}
          </Link>
        </Button>
        <Button
          variant="ghost"
          size="sm"
          disabled={pending}
          onClick={() => void signOut()}
        >
          <LogOutIcon aria-hidden />
          {t("signOut")}
        </Button>
      </>
    );
  }

  return (
    <>
      <Button asChild variant="ghost" size="sm">
        <Link href="/login">{t("signIn")}</Link>
      </Button>
      <Button asChild size="sm">
        <Link href="/register">{t("signUp")}</Link>
      </Button>
    </>
  );
};
