"use client";

import { useFormatter, useTranslations } from "next-intl";
import { useState } from "react";
import { ConfirmDialog } from "@/components/feedback/ConfirmDialog";
import { HiddenBadge } from "@/components/features/moderation/HiddenBadge";
import { ReportButton } from "@/components/features/moderation/ReportButton";
import { ProfileAvatar } from "@/components/features/profile/ProfileAvatar";
import { Button } from "@/components/ui/Button";
import { Link } from "@/i18n/navigation";
import { isOwnComment, type CommentMode } from "@/lib/comments/comments";
import type { CommentResponse, ProfileCardResponse } from "@/types/api";
import { CommentForm } from "./CommentForm";

export interface CommentItemProps {
  comment: CommentResponse;
  author: ProfileCardResponse | undefined;
  mode: CommentMode;
  onEdit: (commentId: string, body: string) => Promise<unknown>;
  onDelete: (commentId: string) => void;
}

export const commentElementId = (commentId: string): string => `comment-${commentId}`;

const CommentAuthor = ({ author }: { author: ProfileCardResponse | undefined }) => {
  const card = useTranslations("social.card");

  if (!author) {
    return <span className="text-sm font-medium text-muted-foreground">{card("unavailable")}</span>;
  }

  return (
    <Link href={`/climbers/${author.slug}`} className="flex min-w-0 items-center gap-2 text-sm font-medium hover:underline">
      <ProfileAvatar displayName={author.displayName} avatarUrl={author.avatarUrl} alt="" size="sm" />
      <span dir="auto" className="truncate">{author.displayName}</span>
    </Link>
  );
};

const CommentMeta = ({ comment }: { comment: CommentResponse }) => {
  const t = useTranslations("comments.item");
  const format = useFormatter();

  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      <time dateTime={comment.createdAtUtc}>
        {format.dateTime(new Date(comment.createdAtUtc), { dateStyle: "medium", timeStyle: "short" })}
      </time>
      {comment.editedAtUtc ? ` · ${t("edited")}` : null}
    </p>
  );
};

const CommentActions = ({
  comment,
  mode,
  onEditing,
  onDeleting,
}: {
  comment: CommentResponse;
  mode: CommentMode;
  onEditing: () => void;
  onDeleting: () => void;
}) => {
  const t = useTranslations("comments.item");
  const report = useTranslations("moderation.report");
  const reportable = mode === "member" && !isOwnComment(comment);

  return (
    <div className="flex flex-wrap gap-1">
      {comment.canEdit ? (
        <Button type="button" variant="ghost" size="sm" onClick={onEditing}>
          {t("edit")}
        </Button>
      ) : null}
      {comment.canDelete ? (
        <Button type="button" variant="ghost" size="sm" onClick={onDeleting}>
          {t("delete")}
        </Button>
      ) : null}
      {reportable ? (
        <ReportButton target={{ type: "Comment", id: comment.id }} label={report("commentTrigger")} />
      ) : null}
    </div>
  );
};

export const CommentItem = ({ comment, author, mode, onEdit, onDelete }: CommentItemProps) => {
  const t = useTranslations("comments.item");
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);

  return (
    <article id={commentElementId(comment.id)} tabIndex={-1} className="flex flex-col gap-2 rounded-md border border-border bg-card p-3 outline-none focus-visible:ring-2 focus-visible:ring-ring">
      <header className="flex flex-wrap items-center justify-between gap-2">
        <CommentAuthor author={author} />
        {comment.isHidden ? <HiddenBadge /> : null}
      </header>
      <CommentMeta comment={comment} />
      {editing ? (
        <CommentForm
          id={`${commentElementId(comment.id)}-edit`}
          label={t("editLabel")}
          submitLabel={t("save")}
          initialBody={comment.body}
          onSubmit={async (body) => {
            await onEdit(comment.id, body);
            setEditing(false);
          }}
          onCancel={() => setEditing(false)}
        />
      ) : (
        <p dir="auto" className="w-fit max-w-prose leading-relaxed whitespace-pre-wrap wrap-break-word text-start">
          {comment.body}
        </p>
      )}
      {editing ? null : (
        <CommentActions comment={comment} mode={mode} onEditing={() => setEditing(true)} onDeleting={() => setConfirming(true)} />
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title={t("deleteTitle")}
        description={t("deleteDescription")}
        confirmLabel={t("delete")}
        onConfirm={() => {
          setConfirming(false);
          onDelete(comment.id);
        }}
      />
    </article>
  );
};
