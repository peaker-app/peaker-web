import "server-only";
import { ApiError } from "@/lib/api/client";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch, type ServerFetchOptions } from "@/lib/api/server";
import type {
  PublicProfileResponse,
  RelationshipSummaryResponse,
} from "@/types/api";

export type ClimberAudience = "anonymous" | "viewer";

export const anonymousRevalidateSeconds = 300;

export const fetchOptionsFor = (audience: ClimberAudience): ServerFetchOptions =>
  audience === "viewer"
    ? { authenticated: true }
    : { revalidate: anonymousRevalidateSeconds };

export const isNotFound = (error: unknown): boolean =>
  error instanceof ApiError && error.problem.status === 404;

export const loadClimberProfile = async (
  slug: string,
  audience: ClimberAudience,
): Promise<PublicProfileResponse | undefined> => {
  try {
    return await serverFetch<PublicProfileResponse>(
      endpoints.profiles.bySlug(slug),
      fetchOptionsFor(audience),
    );
  } catch (error) {
    if (isNotFound(error)) {
      return undefined;
    }

    throw error;
  }
};

export const loadRelationshipSummary = async (
  userId: string,
  audience: ClimberAudience,
): Promise<RelationshipSummaryResponse | undefined> => {
  try {
    return await serverFetch<RelationshipSummaryResponse>(
      endpoints.social.summary(userId),
      fetchOptionsFor(audience),
    );
  } catch {
    return undefined;
  }
};
