"use client";

import { Pagination } from "@/components/feedback/Pagination";
import { useRouter } from "@/i18n/navigation";

export interface FollowListPaginationProps {
  page: number;
  totalPages: number;
  path: string;
}

export const FollowListPagination = ({
  page,
  totalPages,
  path,
}: FollowListPaginationProps) => {
  const router = useRouter();

  return (
    <Pagination
      page={page}
      totalPages={totalPages}
      onPageChange={(next) => router.push(next > 1 ? `${path}?page=${next}` : path)}
    />
  );
};
