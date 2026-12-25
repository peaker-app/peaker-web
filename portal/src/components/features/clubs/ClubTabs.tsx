"use client";

import { useTranslations } from "next-intl";
import { ClubChallenges } from "@/components/features/challenges/ClubChallenges";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/Tabs";
import type { ClubDetailResponse } from "@/types/api";
import { ClubActivity } from "./ClubActivity";
import { ClubMembersList } from "./ClubMembersList";
import { ClubPeaksTable } from "./ClubPeaksTable";
import { ClubRanking } from "./ClubRanking";

export interface ClubTabsProps {
  club: ClubDetailResponse;
  viewerId?: string;
}

export const ClubTabs = ({ club, viewerId }: ClubTabsProps) => {
  const t = useTranslations("clubs.tabs");

  return (
    <Tabs defaultValue="peaks">
      <TabsList aria-label={t("label")}>
        <TabsTrigger value="peaks">{t("peaks")}</TabsTrigger>
        <TabsTrigger value="members">{t("members")}</TabsTrigger>
        <TabsTrigger value="activity">{t("activity")}</TabsTrigger>
        <TabsTrigger value="challenges">{t("challenges")}</TabsTrigger>
        <TabsTrigger value="ranking">{t("ranking")}</TabsTrigger>
      </TabsList>
      <TabsContent value="peaks">
        <ClubPeaksTable clubId={club.id} />
      </TabsContent>
      <TabsContent value="members">
        <ClubMembersList clubId={club.id} />
      </TabsContent>
      <TabsContent value="activity">
        <ClubActivity clubId={club.id} slug={club.slug} viewerId={viewerId} />
      </TabsContent>
      <TabsContent value="challenges">
        <ClubChallenges clubId={club.id} canJoin={viewerId !== undefined && club.myStatus === "Active"} />
      </TabsContent>
      <TabsContent value="ranking">
        <ClubRanking clubId={club.id} viewerId={viewerId} />
      </TabsContent>
    </Tabs>
  );
};
