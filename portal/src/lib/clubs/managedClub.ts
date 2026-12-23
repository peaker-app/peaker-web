import "server-only";
import { notFound } from "next/navigation";
import { canManage } from "@/lib/clubs/clubs";
import { loadClub } from "@/lib/clubs/clubPage";
import type { ClubDetailResponse } from "@/types/api";

export const loadManagedClub = async (slug: string): Promise<ClubDetailResponse> => {
  const club = await loadClub(slug, "viewer");

  if (!club || !canManage(club.myRole)) {
    notFound();
  }

  return club;
};
