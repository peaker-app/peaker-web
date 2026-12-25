"use client";

import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import { TaggedAscentsList } from "./TaggedAscentsList";

export const ProfileAscentTabs = ({ userId, ascents }: { userId: string; ascents: ReactNode }) => {
  const t = useTranslations("profile.public.tabs");

  return (
    <Tabs defaultValue="ascents">
      <TabsList aria-label={t("label")}>
        <TabsTrigger value="ascents">{t("ascents")}</TabsTrigger>
        <TabsTrigger value="tagged">{t("tagged")}</TabsTrigger>
      </TabsList>
      <TabsContent value="ascents">{ascents}</TabsContent>
      <TabsContent value="tagged">
        <TaggedAscentsList userId={userId} />
      </TabsContent>
    </Tabs>
  );
};
