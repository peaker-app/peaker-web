import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import { IntlWrapper } from "@/test/IntlWrapper";
import type { CommentResponse, PagedResponse, ProfileCardResponse } from "@/types/api";

const apiFetch = vi.fn();

vi.mock("@/i18n/navigation", () => ({
  useRouter: () => ({ refresh: vi.fn(), push: vi.fn(), replace: vi.fn() }),
  Link: ({ href, children, ...rest }: { href: unknown; children: ReactNode }) => (
    <a href={typeof href === "string" ? href : JSON.stringify(href)} {...rest}>
      {children}
    </a>
  ),
}));

vi.mock("@/lib/api/client", async () => {
  const actual = await vi.importActual<typeof import("@/lib/api/client")>("@/lib/api/client");

  return { ...actual, apiFetch: (path: string, init?: RequestInit) => apiFetch(path, init) };
});

vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const { CommentThread } = await import("./CommentThread");

const ana: ProfileCardResponse = { userId: "u-ana", displayName: "Ana Peña", slug: "ana", avatarUrl: null, visibility: "Public" };
const bea: ProfileCardResponse = { userId: "u-bea", displayName: "Bea Ríos", slug: "bea", avatarUrl: null, visibility: "Public" };

const comment = (id: string, overrides: Partial<CommentResponse> = {}): CommentResponse => ({
  id,
  ascentId: "a1",
  authorId: ana.userId,
  body: `Comentario ${id}`,
  createdAtUtc: "2026-12-23T10:00:00Z",
  editedAtUtc: null,
  isHidden: false,
  canDelete: false,
  canEdit: false,
  ...overrides,
});

const paged = (items: CommentResponse[], page = 1, totalCount = items.length): PagedResponse<CommentResponse> => ({
  items,
  page,
  size: 20,
  totalCount,
  totalPages: Math.ceil(totalCount / 20),
});

const Wrapper = ({ children }: { children: ReactNode }) => (
  <IntlWrapper>
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      {children}
    </QueryClientProvider>
  </IntlWrapper>
);

let thread: PagedResponse<CommentResponse>;

const respond = (path: string, init?: RequestInit) => {
  if (path.startsWith("profiles/cards")) {
    return Promise.resolve([ana, bea]);
  }

  return init?.method ? Promise.resolve(undefined) : Promise.resolve(thread);
};

beforeEach(() => {
  thread = paged([comment("c1")]);
  apiFetch.mockImplementation(respond);
});

afterEach(() => {
  vi.clearAllMocks();
});

const renderThread = (mode: "anonymous" | "member" = "member") =>
  render(<CommentThread ascentId="a1" mode={mode} signInNext="/ascents/a1" />, { wrapper: Wrapper });

describe("CommentThread", () => {
  it("commentThread_listsTheCommentsWithAuthorAndCount", async () => {
    thread = paged([comment("c1"), comment("c2", { authorId: bea.userId })]);
    renderThread();

    expect(await screen.findByRole("heading", { name: "2 comments" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "Bea Ríos" })).toHaveAttribute("href", "/climbers/bea");
    expect(apiFetch).toHaveBeenCalledWith("social/ascents/a1/comments?page=1&size=20", undefined);
  });

  it("commentThread_scriptInTheBody_isPaintedAsText", async () => {
    thread = paged([comment("c1", { body: "<script>alert(1)</script>" })]);
    const { container } = renderThread();

    expect(await screen.findByText("<script>alert(1)</script>")).toBeInTheDocument();
    expect(container.querySelector("script")).toBeNull();
  });

  it("commentThread_anonymous_offersToSignInInsteadOfTheForm", async () => {
    renderThread("anonymous");

    expect(await screen.findByRole("link", { name: "Sign in to comment" })).toHaveAttribute(
      "href",
      JSON.stringify({ pathname: "/login", query: { next: "/ascents/a1" } }),
    );
    expect(screen.queryByLabelText("Write a comment")).toBeNull();
    expect(screen.queryByRole("button", { name: "Report" })).toBeNull();
  });

  it("commentThread_empty_saysSo", async () => {
    thread = paged([]);
    renderThread();

    expect(await screen.findByText("No comments yet.")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Comments" })).toBeInTheDocument();
  });

  it("commentThread_post_sendsTheTrimmedTextAndAnnouncesIt", async () => {
    renderThread();

    await userEvent.type(await screen.findByLabelText("Write a comment"), "  ¡Enhorabuena!  ");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/ascents/a1/comments", {
        method: "POST",
        body: JSON.stringify({ body: "¡Enhorabuena!" }),
      }),
    );
    expect(await screen.findByText("Comment posted.")).toBeInTheDocument();
    expect(screen.getByLabelText("Write a comment")).toHaveValue("");
  });

  it("commentThread_emptyPost_marksTheFieldWithoutSending", async () => {
    renderThread();

    await userEvent.click(await screen.findByRole("button", { name: "Post" }));

    expect(screen.getByLabelText("Write a comment")).toHaveAttribute("aria-invalid", "true");
    expect(screen.getByText("Write something before posting.")).toBeInTheDocument();
    expect(apiFetch).not.toHaveBeenCalledWith("social/ascents/a1/comments", expect.objectContaining({ method: "POST" }));
  });

  it("commentThread_rateLimited_isExplainedInline", async () => {
    apiFetch.mockImplementation((path: string, init?: RequestInit) =>
      init?.method === "POST" ? Promise.reject(new ApiError({ status: 429, title: "Comment.RateLimited" })) : respond(path, init),
    );
    renderThread();

    await userEvent.type(await screen.findByLabelText("Write a comment"), "Uno más");
    await userEvent.click(screen.getByRole("button", { name: "Post" }));

    expect(await screen.findByRole("status")).toHaveTextContent("You've written a lot of comments in a short time.");
  });

  it("commentThread_ownComment_canBeEditedInPlace", async () => {
    thread = paged([comment("c1", { canEdit: true, canDelete: true })]);
    renderThread();

    await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
    const field = screen.getByLabelText("Edit your comment");
    await userEvent.clear(field);
    await userEvent.type(field, "Corregido");
    await userEvent.click(screen.getByRole("button", { name: "Save" }));

    await waitFor(() =>
      expect(apiFetch).toHaveBeenCalledWith("social/comments/c1", {
        method: "PUT",
        body: JSON.stringify({ body: "Corregido" }),
      }),
    );
    expect(screen.queryByRole("button", { name: "Report" })).toBeNull();
  });

  it("commentThread_ascentOwner_deletesSomeoneElsesAfterConfirming", async () => {
    thread = paged([comment("c1", { canDelete: true })]);
    renderThread();

    await userEvent.click(await screen.findByRole("button", { name: "Delete" }));
    await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(apiFetch).toHaveBeenCalledWith("social/comments/c1", { method: "DELETE" }));
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.getByRole("button", { name: "Report" })).toBeInTheDocument();
  });

  it("commentThread_someoneElsesComment_canBeReported", async () => {
    renderThread();

    await userEvent.click(await screen.findByRole("button", { name: "Report" }));

    expect(await screen.findByRole("dialog", { name: "Report this comment" })).toBeInTheDocument();
  });

  it("commentThread_ownHiddenComment_isMarkedAndNotEditable", async () => {
    thread = paged([comment("c1", { isHidden: true, canDelete: true, editedAtUtc: "2026-12-23T11:00:00Z" })]);
    renderThread();

    expect(await screen.findByText("Hidden by moderation")).toBeInTheDocument();
    expect(screen.getByText(/edited/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
    expect(screen.queryByRole("button", { name: "Report" })).toBeNull();
  });

  it("commentThread_loadMore_asksForTheNextPage", async () => {
    thread = paged([comment("c1")], 1, 21);
    renderThread();

    await screen.findByText("Comentario c1");
    thread = paged([comment("c21")], 2, 21);
    await userEvent.click(screen.getByRole("button", { name: "See more comments" }));

    expect(await screen.findByText("Comentario c21")).toBeInTheDocument();
    expect(apiFetch).toHaveBeenCalledWith("social/ascents/a1/comments?page=2&size=20", undefined);
    expect(screen.queryByRole("button", { name: "See more comments" })).toBeNull();
  });

  it("commentThread_failingToLoad_saysWhy", async () => {
    apiFetch.mockRejectedValue(new ApiError({ status: 404, title: "Social.AscentNotFound" }));
    renderThread();

    expect(await screen.findByRole("alert")).toBeInTheDocument();
  });
});
