import { getTranslations } from "next-intl/server";
import { EmptyState } from "@/components/feedback/EmptyState";
import { ErrorState } from "@/components/feedback/ErrorState";
import { AscentCard } from "@/components/features/ascents/AscentCard";
import { endpoints } from "@/lib/api/endpoints";
import { serverFetch } from "@/lib/api/server";
import {
  fetchOptionsFor,
  isNotFound,
  type ClimberAudience,
} from "@/lib/social/climberProfile";
import type { AscentSummaryResponse, PagedResponse } from "@/types/api";

const pageSize = 20;

export interface PublicAscentsListProps {
  userId: string;
  audience?: ClimberAudience;
}

type AscentsOutcome =
  | { kind: "loaded"; ascents: PagedResponse<AscentSummaryResponse> }
  | { kind: "hidden" }
  | { kind: "failed" };

const loadAscents = async (
  userId: string,
  audience: ClimberAudience,
): Promise<AscentsOutcome> => {
  try {
    const ascents = await serverFetch<PagedResponse<AscentSummaryResponse>>(
      `${endpoints.ascents.byUser(userId)}?page=1&size=${pageSize}`,
      fetchOptionsFor(audience),
    );

    return { kind: "loaded", ascents };
  } catch (error) {
    return isNotFound(error) ? { kind: "hidden" } : { kind: "failed" };
  }
};

export const PublicAscentsList = async ({
  userId,
  audience = "anonymous",
}: PublicAscentsListProps) => {
  const t = await getTranslations("profile.public");
  const outcome = await loadAscents(userId, audience);

  if (outcome.kind === "failed") {
    return <ErrorState message={t("ascentsUnavailable")} />;
  }

  if (outcome.kind === "hidden") {
    return <EmptyState title={t("ascentsHidden")} />;
  }

  if (outcome.ascents.items.length === 0) {
    return <EmptyState title={t("empty")} />;
  }

  return (
    <ul className="flex flex-col gap-3">
      {outcome.ascents.items.map((ascent) => (
        <AscentCard
          key={ascent.id}
          ascent={ascent}
          href={`/ascents/${ascent.id}`}
        />
      ))}
    </ul>
  );
};
