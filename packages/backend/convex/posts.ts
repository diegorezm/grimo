import { createCommentSchema, createPostSchema, editionPages } from "@grimo/core";
import { v } from "convex/values";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { internalMutation, type MutationCtx, mutation, query } from "./_generated/server";
import { bookSummary, postView, recordActivity, updatePostFor } from "./model/content";
import { appError, notFound, parse } from "./model/errors";
import { earnLeaves } from "./model/leaves";
import { deleteComment, deletePost, deletePostChildren } from "./model/moderation";
import { notify, notifyMentions, unnotify } from "./model/notifications";
import { enforceRateLimit } from "./model/rateLimit";
import { authorOf, getViewer, requireVerifiedViewer, requireViewer } from "./model/readers";
import {
  blockedIds,
  canSeeReader,
  isBlockedBetween,
  isBookVisible,
  isHidden,
} from "./model/safety";
import { updateShelfEntry } from "./model/shelves";
import { postKind } from "./schema";

/** Creates a review, note or quote (and its feed activity). Used by the seed too. */
export async function createPost(
  ctx: MutationCtx,
  authorId: Id<"users">,
  input: {
    kind: "review" | "note" | "quote";
    bookId: Id<"books"> | null;
    rating: number | null;
    body: string;
    hasSpoilers: boolean;
    page?: number | null;
  },
  now = Date.now(),
) {
  const postId = await ctx.db.insert("posts", {
    authorId,
    ...input,
    likeCount: 0,
    commentCount: 0,
  });
  await recordActivity(ctx, {
    actorId: authorId,
    kind: "posted",
    postId,
    bookId: input.bookId,
    // The feed says "guardou uma citação" for quotes.
    data: { postKind: input.kind },
    createdAt: now,
  });
  if (input.kind === "review" && input.bookId) {
    await earnLeaves(ctx, authorId, "review", input.bookId, now);
  }
  await notifyMentions(ctx, { actorId: authorId, text: input.body, postId }, now);
  return postId;
}

/** A post `userId` may like or comment on: it exists and nobody blocked anybody. */
async function interactablePost(ctx: MutationCtx, userId: Id<"users">, postId: Id<"posts">) {
  const post = await ctx.db.get(postId);
  if (!post) throw notFound("Post");
  if (await isBlockedBetween(ctx, userId, post.authorId)) {
    throw appError("FORBIDDEN", "Não é possível interagir com esse post.");
  }
  return post;
}

export async function setLike(
  ctx: MutationCtx,
  userId: Id<"users">,
  postId: Id<"posts">,
  like: boolean,
) {
  const post = await interactablePost(ctx, userId, postId);
  const existing = await ctx.db
    .query("postLikes")
    .withIndex("by_post_user", (q) => q.eq("postId", postId).eq("userId", userId))
    .unique();
  if (like && !existing) {
    await ctx.db.insert("postLikes", { postId, userId });
    await ctx.db.patch(postId, { likeCount: post.likeCount + 1 });
    await notify(ctx, { userId: post.authorId, actorId: userId, kind: "like", postId });
  } else if (!like && existing) {
    await ctx.db.delete(existing._id);
    await ctx.db.patch(postId, { likeCount: Math.max(0, post.likeCount - 1) });
    await unnotify(ctx, { userId: post.authorId, actorId: userId, kind: "like", postId });
  }
  return { liked: like };
}

export async function addComment(
  ctx: MutationCtx,
  authorId: Id<"users">,
  postId: Id<"posts">,
  body: string,
) {
  const post = await interactablePost(ctx, authorId, postId);
  const id = await ctx.db.insert("postComments", { postId, authorId, body });
  await ctx.db.patch(postId, { commentCount: post.commentCount + 1 });
  const target = { postId, commentId: id, actorId: authorId };
  await notify(ctx, { ...target, userId: post.authorId, kind: "comment" });
  await notifyMentions(ctx, { ...target, text: body, skip: [post.authorId] });
  return id;
}

export const create = mutation({
  args: {
    kind: postKind,
    bookId: v.optional(v.union(v.id("books"), v.null())),
    rating: v.optional(v.union(v.number(), v.null())),
    body: v.string(),
    hasSpoilers: v.optional(v.boolean()),
    page: v.optional(v.union(v.number(), v.null())),
  },
  handler: async (ctx, args) => {
    const viewer = await requireVerifiedViewer(ctx);
    const input = parse(createPostSchema, args);
    await enforceRateLimit(ctx, "createPost", viewer._id);
    const bookId = input.bookId as Id<"books"> | null;
    if (bookId && !(await ctx.db.get(bookId))) throw notFound("Livro");
    // One rating per reader and book, the shelf's: a review shows it, or sets it.
    const entry =
      input.kind === "review" && bookId
        ? await ctx.db
            .query("shelfEntries")
            .withIndex("by_user_book", (q) => q.eq("userId", viewer._id).eq("bookId", bookId))
            .unique()
        : null;
    const rating = input.rating ?? entry?.rating ?? null;
    const postId = await createPost(ctx, viewer._id, { ...input, bookId, rating });
    if (entry && rating !== entry.rating) {
      await updateShelfEntry(ctx, viewer._id, entry._id, { rating });
    }
    return { post: { id: postId } };
  },
});

/** Comments shown on a post: the most recent ones (`olderComments` says some were left out). */
const COMMENT_LIMIT = 200;

/** A post with its author, book and latest comments (oldest first). Public. */
export const get = query({
  args: { id: v.string() },
  handler: async (ctx, args) => {
    const id = ctx.db.normalizeId("posts", args.id);
    const post = id ? await ctx.db.get(id) : null;
    if (!post) throw notFound("Post");
    const viewer = await getViewer(ctx);
    const blocked = await blockedIds(ctx, viewer?._id ?? null);
    const [author, book, view, comments] = await Promise.all([
      ctx.db.get(post.authorId),
      post.bookId ? ctx.db.get(post.bookId) : null,
      postView(ctx, post, viewer?._id ?? null, blocked),
      ctx.db
        .query("postComments")
        .withIndex("by_post", (q) => q.eq("postId", post._id))
        .order("desc")
        .take(COMMENT_LIMIT + 1),
    ]);
    const olderComments = comments.length > COMMENT_LIMIT;
    const latest = comments.slice(0, COMMENT_LIMIT).reverse();
    if (!author || isHidden(author) || blocked.has(author._id)) throw notFound("Post");
    if (!(await canSeeReader(ctx, viewer?._id ?? null, author))) throw notFound("Post");
    // An update shows what happened ("está lendo · p. 120 de 300") above the note.
    const activity =
      post.kind === "update"
        ? await ctx.db
            .query("activities")
            .withIndex("by_post", (q) => q.eq("postId", post._id))
            .first()
        : null;
    const entry =
      activity && book
        ? await ctx.db
            .query("shelfEntries")
            .withIndex("by_user_book", (q) => q.eq("userId", post.authorId).eq("bookId", book._id))
            .unique()
        : null;
    const commentViews = await Promise.all(
      latest.map(async (comment) => {
        const commenter = await ctx.db.get(comment.authorId);
        return commenter && !isHidden(commenter) && !blocked.has(commenter._id)
          ? {
              id: comment._id,
              body: comment.body,
              createdAt: comment._creationTime,
              author: authorOf(commenter),
            }
          : null;
      }),
    );
    return {
      post: { ...view, author: authorOf(author), book: book ? bookSummary(book) : null },
      update: activity
        ? {
            kind: activity.kind,
            data: activity.data,
            pages: editionPages(entry?.pageCount, book?.pageCount ?? null),
          }
        : null,
      comments: commentViews.filter((comment) => comment !== null),
      olderComments,
    };
  },
});

export const remove = mutation({
  args: { id: v.id("posts") },
  handler: async (ctx, { id }) => {
    const viewer = await requireViewer(ctx);
    const post = await ctx.db.get(id);
    if (!post || post.authorId !== viewer._id) return null;
    await deletePost(ctx, post);
    return null;
  },
});

/** Erases a deleted post's likes, comments and notifications, a batch per run. */
export const purgeChildren = internalMutation({
  args: { postId: v.id("posts") },
  handler: async (ctx, { postId }) => {
    if (await deletePostChildren(ctx, postId)) {
      await ctx.scheduler.runAfter(0, internal.posts.purgeChildren, { postId });
    }
    return null;
  },
});

/** Like (`like: true`) or unlike a post. Idempotent. */
export const setLiked = mutation({
  args: { postId: v.id("posts"), like: v.boolean() },
  handler: async (ctx, { postId, like }) => {
    const viewer = await requireVerifiedViewer(ctx);
    return setLike(ctx, viewer._id, postId, like);
  },
});

export const comment = mutation({
  args: { postId: v.id("posts"), body: v.string() },
  handler: async (ctx, args) => {
    const viewer = await requireVerifiedViewer(ctx);
    const { body } = parse(createCommentSchema, args);
    await enforceRateLimit(ctx, "createComment", viewer._id);
    return { comment: { id: await addComment(ctx, viewer._id, args.postId, body) } };
  },
});

/** Deletes a comment: its author may, and so may the author of the post it is on. */
export const removeComment = mutation({
  args: { id: v.id("postComments") },
  handler: async (ctx, { id }) => {
    const viewer = await requireViewer(ctx);
    const comment = await ctx.db.get(id);
    if (!comment) return null;
    const post = await ctx.db.get(comment.postId);
    if (comment.authorId !== viewer._id && post?.authorId !== viewer._id) {
      throw appError("FORBIDDEN", "Você não pode apagar esse comentário.");
    }
    await deleteComment(ctx, comment);
    return null;
  },
});

/** A feed update `userId` may react to: its reader and book are visible, nobody blocked anybody. */
async function updatePost(ctx: MutationCtx, userId: Id<"users">, activityId: Id<"activities">) {
  const activity = await ctx.db.get(activityId);
  const [actor, book] = await Promise.all([
    activity ? ctx.db.get(activity.actorId) : null,
    activity?.bookId ? ctx.db.get(activity.bookId) : null,
  ]);
  const visible = activity && actor && !isHidden(actor) && (!book || isBookVisible(book, userId));
  if (!visible) throw notFound("Atualização");
  const postId = await updatePostFor(ctx, activity as Doc<"activities">);
  if (!postId) throw appError("INVALID", "Não dá para reagir a essa atualização.");
  return postId;
}

/**
 * Like or unlike an update in the feed ("está lendo", "terminou de ler"…), like Skoob. Its
 * post is made on the first like, so likes, comments and notifications work like on posts.
 */
export const setActivityLiked = mutation({
  args: { activityId: v.id("activities"), like: v.boolean() },
  handler: async (ctx, { activityId, like }) => {
    const viewer = await requireVerifiedViewer(ctx);
    const activity = await ctx.db.get(activityId);
    // Nothing to unlike on an update nobody reacted to.
    if (!like && !activity?.postId) return { liked: false };
    return setLike(ctx, viewer._id, await updatePost(ctx, viewer._id, activityId), like);
  },
});

/** The post to open for commenting on a feed update (made if it has none yet). */
export const activityPost = mutation({
  args: { activityId: v.id("activities") },
  handler: async (ctx, { activityId }) => {
    const viewer = await requireVerifiedViewer(ctx);
    return { post: { id: await updatePost(ctx, viewer._id, activityId) } };
  },
});

/** Your own quotes, newest first: to pick the one highlighted on your profile. */
export const myQuotes = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const quotes = await ctx.db
      .query("posts")
      .withIndex("by_author", (q) => q.eq("authorId", viewer._id))
      .order("desc")
      .filter((q) => q.eq(q.field("kind"), "quote"))
      .take(50);
    return {
      items: await Promise.all(
        quotes.map(async (post) => ({
          id: post._id,
          body: post.body,
          page: post.page ?? null,
          bookTitle: post.bookId ? ((await ctx.db.get(post.bookId))?.title ?? null) : null,
        })),
      ),
    };
  },
});
