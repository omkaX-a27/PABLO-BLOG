import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Eye,
  LogOut,
  Pencil,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  compressImageFile,
  createBlogPost,
  deleteBlogPost,
  estimateReadTime,
  fetchSubscribers,
  isSafeImageSrc,
  sanitizeSlug,
  saveSiteProfile,
  updateBlogPost,
} from '../lib/blogService';
import {
  ADMIN_EMAIL,
  isAuthorizedAdmin,
  logOut,
  signInWithGoogle,
} from '../lib/firebase';
import type {
  BlogPost,
  PostCategory,
  PostDraftInput,
  SiteProfile,
  SubscriberRecord,
} from '../types/blog';

interface AdminViewProps {
  authReady: boolean;
  user: User | null;
  posts: BlogPost[];
  profile: SiteProfile;
  initialEditPostId: string | null;
  onClearInitialEdit: () => void;
  onViewPost: (post: BlogPost) => void;
  onProfileUpdated: (profile: SiteProfile) => void;
}

type AdminTab = 'posts' | 'profile' | 'subscribers';

const EMPTY_DRAFT: PostDraftInput = {
  title: '',
  slug: '',
  category: 'Essays',
  topicLabel: '',
  body: '',
  photoUrl: '',
  captionLabel: '',
  caption: '',
};

export const AdminView: React.FC<AdminViewProps> = ({
  authReady,
  user,
  posts,
  profile,
  initialEditPostId,
  onClearInitialEdit,
  onViewPost,
  onProfileUpdated,
}) => {
  const [tab, setTab] = useState<AdminTab>('posts');
  const [editingPostId, setEditingPostId] = useState<string | null>(null);
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);
  const [draft, setDraft] = useState<PostDraftInput>(EMPTY_DRAFT);
  const [savingPost, setSavingPost] = useState(false);
  const [postError, setPostError] = useState<string | null>(null);
  const [postNotice, setPostNotice] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);

  const [profileForm, setProfileForm] = useState<SiteProfile>(profile);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  const [subscribers, setSubscribers] = useState<SubscriberRecord[]>([]);
  const [loadingSubscribers, setLoadingSubscribers] = useState(false);
  const [subscribersError, setSubscribersError] = useState<string | null>(null);

  const [authError, setAuthError] = useState<string | null>(null);

  const postFileRef = useRef<HTMLInputElement>(null);
  const profileFileRef = useRef<HTMLInputElement>(null);

  const authorized = isAuthorizedAdmin(user);

  useEffect(() => {
    setProfileForm(profile);
  }, [profile]);

  useEffect(() => {
    if (!initialEditPostId) return;
    const match = posts.find((p) => p.id === initialEditPostId);
    if (match) {
      setTab('posts');
      setEditingPostId(match.id);
      setSlugManuallyEdited(true);
      setDraft({
        title: match.title,
        slug: match.slug,
        category: match.category,
        topicLabel: match.topicLabel,
        body: match.body,
        photoUrl: match.photoUrl,
        captionLabel: match.captionLabel,
        caption: match.caption,
      });
      onClearInitialEdit();
    }
  }, [initialEditPostId, posts, onClearInitialEdit]);

  useEffect(() => {
    if (!authorized || tab !== 'subscribers') return;
    let cancelled = false;
    setLoadingSubscribers(true);
    setSubscribersError(null);

    fetchSubscribers()
      .then((rows) => {
        if (!cancelled) setSubscribers(rows);
      })
      .catch((err) => {
        if (!cancelled) {
          setSubscribersError(
            err instanceof Error ? err.message : 'Unable to load subscribers.'
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSubscribers(false);
      });

    return () => {
      cancelled = true;
    };
  }, [authorized, tab]);

  const handleSignIn = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Sign-in could not be completed.'
      );
    }
  };

  const resetEditor = () => {
    setEditingPostId(null);
    setSlugManuallyEdited(false);
    setDraft(EMPTY_DRAFT);
    setPostError(null);
  };

  const startEditingPost = (post: BlogPost) => {
    setEditingPostId(post.id);
    setSlugManuallyEdited(true);
    setPostError(null);
    setPostNotice(null);
    setDraft({
      title: post.title,
      slug: post.slug,
      category: post.category,
      topicLabel: post.topicLabel,
      body: post.body,
      photoUrl: post.photoUrl,
      captionLabel: post.captionLabel,
      caption: post.caption,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePostPhotoUpload = async (file: File) => {
    setUploadingImage(true);
    setPostError(null);
    try {
      const compressed = await compressImageFile(file);
      setDraft((prev) => ({ ...prev, photoUrl: compressed }));
    } catch (err) {
      setPostError(
        err instanceof Error ? err.message : 'Could not process image file.'
      );
    } finally {
      setUploadingImage(false);
    }
  };

  const handleProfilePhotoUpload = async (file: File) => {
    setProfileError(null);
    try {
      const compressed = await compressImageFile(file);
      setProfileForm((prev) => ({ ...prev, photoUrl: compressed }));
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Could not process image file.'
      );
    }
  };

  const handleSavePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !authorized) return;

    setPostError(null);
    setPostNotice(null);

    const normalizedSlug = sanitizeSlug(draft.slug || draft.title);
    if (!draft.title.trim()) {
      setPostError('Please enter a post title.');
      return;
    }
    if (!draft.body.trim()) {
      setPostError('Please enter the post body content.');
      return;
    }
    if (draft.photoUrl.trim() && !isSafeImageSrc(draft.photoUrl)) {
      setPostError('Photo URL must begin with https://, http://, or be an uploaded image.');
      return;
    }

    setSavingPost(true);
    try {
      const payload: PostDraftInput = {
        ...draft,
        slug: normalizedSlug,
      };
      if (editingPostId) {
        await updateBlogPost(editingPostId, payload);
        setPostNotice('Post updated.');
      } else {
        await createBlogPost(user.uid, payload);
        setPostNotice('Post published.');
      }
      resetEditor();
    } catch (err) {
      setPostError(
        err instanceof Error ? err.message : 'Unable to save post.'
      );
    } finally {
      setSavingPost(false);
    }
  };

  const handleDeletePost = async (postId: string) => {
    setDeletingId(postId);
    setPostError(null);
    try {
      await deleteBlogPost(postId);
      if (editingPostId === postId) {
        resetEditor();
      }
      setConfirmDeleteId(null);
      setPostNotice('Post deleted.');
    } catch (err) {
      setPostError(
        err instanceof Error ? err.message : 'Unable to delete post.'
      );
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileNotice(null);
    setSavingProfile(true);
    try {
      await saveSiteProfile(profileForm);
      onProfileUpdated(profileForm);
      setProfileNotice('Profile settings saved.');
    } catch (err) {
      setProfileError(
        err instanceof Error ? err.message : 'Unable to save profile.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  if (!authReady) {
    return (
      <div className="py-12">
        <p className="font-serif text-base text-[#555555]">
          Checking authentication...
        </p>
      </div>
    );
  }

  if (!user) {
    return (
      <div>
        <header className="border-b border-[#E5E5E0] pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
            Admin
          </h1>
          <p className="mt-2 font-serif text-[17px] text-[#555555]">
            Sign in with your authorized author account ({ADMIN_EMAIL}) to publish, edit, or delete blog posts.
          </p>
        </header>

        <div className="mt-8 rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-6">
          <button
            type="button"
            onClick={handleSignIn}
            className="min-h-[42px] rounded-sm bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#E87A1E]"
          >
            Sign in with Google
          </button>
          {authError && (
            <p role="alert" className="mt-3 text-xs text-[#C2410C]">
              {authError}
            </p>
          )}
        </div>
      </div>
    );
  }

  if (!authorized) {
    return (
      <div>
        <header className="border-b border-[#E5E5E0] pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
            Admin Access Restricted
          </h1>
        </header>
        <div className="mt-6 rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-6 text-sm text-[#111111]">
          <p>
            Signed in as <strong>{user.email || 'unknown account'}</strong>. Only{' '}
            <strong>{ADMIN_EMAIL}</strong> is authorized to manage posts on Pablo&apos;s Blog.
          </p>
          <button
            type="button"
            onClick={() => void logOut()}
            className="mt-4 inline-flex min-h-[38px] items-center gap-2 rounded-sm border border-[#D4D4CE] bg-white px-4 py-1.5 text-xs font-semibold text-[#111111] hover:border-[#111111]"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign out</span>
          </button>
        </div>
      </div>
    );
  }

  const readTimePreview = estimateReadTime(draft.body);

  return (
    <div>
      {/* Admin Top Header */}
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E5E0] pb-5">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
            Admin
          </h1>
          <p className="mt-1 text-xs text-[#555555]">
            Signed in as {user.email}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void logOut()}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-sm border border-[#D4D4CE] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#111111] transition-colors hover:border-[#111111]"
        >
          <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Sign out</span>
        </button>
      </header>

      {/* Admin Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="mt-5 flex flex-wrap gap-2 border-b border-[#E5E5E0] pb-4"
      >
        {(
          [
            { id: 'posts', label: `Posts (${posts.length})` },
            { id: 'profile', label: 'Profile & Now' },
            { id: 'subscribers', label: 'Subscribers' },
          ] as const
        ).map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setTab(item.id)}
              className={`min-h-[36px] rounded-sm px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#1A1A1A] text-white'
                  : 'bg-[#F7F7F5] text-[#555555] hover:text-[#111111]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Posts Editor & List */}
      {tab === 'posts' && (
        <div className="mt-8 space-y-12">
          <form onSubmit={handleSavePost} className="space-y-5">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-lg font-bold tracking-tight text-[#111111]">
                {editingPostId ? 'Edit post' : 'New post'}
              </h2>
              {editingPostId && (
                <button
                  type="button"
                  onClick={resetEditor}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#555555] hover:text-[#111111]"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Switch to new post</span>
                </button>
              )}
            </div>

            {postNotice && (
              <div
                role="status"
                className="flex items-center gap-2 rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5 text-xs font-medium text-[#111111]"
              >
                <Check className="h-4 w-4 text-[#E87A1E]" aria-hidden="true" />
                <span>{postNotice}</span>
              </div>
            )}

            {postError && (
              <p role="alert" className="text-xs font-medium text-[#C2410C]">
                {postError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="admin-post-title"
                  className="block text-xs font-bold text-[#111111]"
                >
                  Title
                </label>
                <input
                  id="admin-post-title"
                  type="text"
                  maxLength={200}
                  required
                  value={draft.title}
                  onChange={(e) => {
                    const nextTitle = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      title: nextTitle,
                      slug: slugManuallyEdited
                        ? prev.slug
                        : sanitizeSlug(nextTitle),
                    }));
                  }}
                  placeholder="Enter post headline..."
                  className="mt-1.5 min-h-[42px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="admin-post-slug"
                  className="block text-xs font-bold text-[#111111]"
                >
                  Slug
                </label>
                <input
                  id="admin-post-slug"
                  type="text"
                  maxLength={200}
                  required
                  value={draft.slug}
                  onChange={(e) => {
                    setSlugManuallyEdited(true);
                    setDraft((prev) => ({
                      ...prev,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'),
                    }));
                  }}
                  placeholder="my-post-slug"
                  className="mt-1.5 min-h-[40px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="admin-post-category"
                    className="block text-xs font-bold text-[#111111]"
                  >
                    Category
                  </label>
                  <select
                    id="admin-post-category"
                    value={draft.category}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        category: e.target.value as PostCategory,
                      }))
                    }
                    className="mt-1.5 min-h-[40px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                  >
                    <option value="Essays">Essays</option>
                    <option value="Ideas">Ideas</option>
                    <option value="Guides">Guides</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="admin-post-topic"
                    className="block text-xs font-bold text-[#111111]"
                  >
                    Topic label
                  </label>
                  <input
                    id="admin-post-topic"
                    type="text"
                    maxLength={100}
                    value={draft.topicLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, topicLabel: e.target.value }))
                    }
                    placeholder="Philosophy"
                    className="mt-1.5 min-h-[40px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Photo URL or Upload */}
            <div className="rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="admin-photo-url"
                  className="text-xs font-bold text-[#111111]"
                >
                  Photo URL or upload (optional)
                </label>

                <div className="flex items-center gap-2">
                  <input
                    ref={postFileRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void handlePostPhotoUpload(file);
                      e.target.value = '';
                    }}
                  />
                  <button
                    type="button"
                    disabled={uploadingImage}
                    onClick={() => postFileRef.current?.click()}
                    className="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border border-[#D4D4CE] bg-white px-3 py-1 text-xs font-semibold text-[#111111] hover:border-[#111111]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{uploadingImage ? 'Processing...' : 'Upload photo'}</span>
                  </button>
                  {draft.photoUrl && (
                    <button
                      type="button"
                      onClick={() =>
                        setDraft((prev) => ({ ...prev, photoUrl: '' }))
                      }
                      aria-label="Remove photo"
                      className="inline-flex min-h-[34px] items-center gap-1 rounded-sm border border-[#D4D4CE] bg-white px-2.5 py-1 text-xs text-[#555555] hover:text-[#111111]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Clear</span>
                    </button>
                  )}
                </div>
              </div>

              <input
                id="admin-photo-url"
                type="text"
                value={draft.photoUrl.startsWith('data:image/') ? '' : draft.photoUrl}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, photoUrl: e.target.value }))
                }
                placeholder={
                  draft.photoUrl.startsWith('data:image/')
                    ? 'Uploaded image attached (paste a URL here to replace)'
                    : 'https://example.com/photo.jpg'
                }
                className="min-h-[38px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
              />

              {draft.photoUrl && isSafeImageSrc(draft.photoUrl) && (
                <div className="overflow-hidden rounded-sm border border-[#E5E5E0] bg-white">
                  <img
                    src={draft.photoUrl}
                    alt="Post preview"
                    className="max-h-52 w-full object-cover"
                  />
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="admin-caption-label"
                    className="block text-xs font-bold text-[#111111]"
                  >
                    Caption label
                  </label>
                  <input
                    id="admin-caption-label"
                    type="text"
                    maxLength={120}
                    value={draft.captionLabel}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        captionLabel: e.target.value,
                      }))
                    }
                    placeholder="FIELD NOTE · KOLKATA"
                    className="mt-1 min-h-[38px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 text-xs uppercase tracking-wider text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="admin-caption-text"
                    className="block text-xs font-bold text-[#111111]"
                  >
                    Caption
                  </label>
                  <input
                    id="admin-caption-text"
                    type="text"
                    maxLength={400}
                    value={draft.caption}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, caption: e.target.value }))
                    }
                    placeholder="Clean caption beneath the photo..."
                    className="mt-1 min-h-[38px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 font-serif text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Body Content */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <label
                  htmlFor="admin-post-body"
                  className="block text-xs font-bold text-[#111111]"
                >
                  Body content
                </label>
                <span className="text-xs text-[#555555] tabular-nums">
                  {readTimePreview} min read · Separate paragraphs with blank lines (use ## for subheadings)
                </span>
              </div>
              <textarea
                id="admin-post-body"
                rows={12}
                maxLength={50000}
                required
                value={draft.body}
                onChange={(e) =>
                  setDraft((prev) => ({ ...prev, body: e.target.value }))
                }
                placeholder="Write your essay here..."
                className="mt-1.5 w-full rounded-sm border border-[#D4D4CE] bg-white p-4 font-serif text-[17px] leading-[1.7] text-[#111111] focus:border-[#111111] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="submit"
                disabled={savingPost}
                className="min-h-[42px] rounded-sm bg-[#E87A1E] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#D46A12] disabled:opacity-60"
              >
                {savingPost
                  ? 'Saving...'
                  : editingPostId
                  ? 'Save changes'
                  : 'Publish post'}
              </button>

              {editingPostId && (
                <button
                  type="button"
                  onClick={resetEditor}
                  className="min-h-[42px] rounded-sm border border-[#D4D4CE] bg-white px-4 py-2 text-xs font-semibold text-[#111111] hover:border-[#111111]"
                >
                  Cancel edit
                </button>
              )}
            </div>
          </form>

          {/* Existing Posts Management List */}
          <section className="border-t border-[#E5E5E0] pt-8">
            <h2 className="text-lg font-bold tracking-tight text-[#111111]">
              Published posts
            </h2>

            {posts.length === 0 ? (
              <p className="mt-3 font-serif text-base text-[#555555]">
                No posts in the database yet. Use the form above to publish your first post.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-[#E5E5E0] border-y border-[#E5E5E0]">
                {posts.map((post) => (
                  <li
                    key={post.id}
                    className="flex flex-col justify-between gap-3 py-4 sm:flex-row sm:items-center"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[#111111]">
                        {post.title}
                      </p>
                      <p className="mt-0.5 text-xs text-[#555555] tabular-nums">
                        {post.category} · /{post.slug} · {post.publishedDate}
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onViewPost(post)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-sm border border-[#D4D4CE] bg-white px-2.5 py-1 text-xs font-medium text-[#111111] hover:border-[#111111]"
                      >
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>View</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => startEditingPost(post)}
                        className="inline-flex min-h-[34px] items-center gap-1 rounded-sm border border-[#D4D4CE] bg-white px-2.5 py-1 text-xs font-medium text-[#111111] hover:border-[#111111]"
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Edit</span>
                      </button>

                      {confirmDeleteId === post.id ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === post.id}
                            onClick={() => void handleDeletePost(post.id)}
                            className="min-h-[34px] rounded-sm bg-[#C2410C] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#9A3412]"
                          >
                            {deletingId === post.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[34px] rounded-sm border border-[#D4D4CE] bg-white px-2.5 py-1 text-xs text-[#555555]"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          aria-label={`Delete ${post.title}`}
                          className="inline-flex min-h-[34px] items-center gap-1 rounded-sm border border-[#D4D4CE] bg-white px-2.5 py-1 text-xs font-medium text-[#C2410C] hover:border-[#C2410C]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Delete</span>
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {/* Tab 2: Profile & Now */}
      {tab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="mt-8 space-y-5">
          {profileNotice && (
            <div
              role="status"
              className="flex items-center gap-2 rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] px-4 py-2.5 text-xs font-medium text-[#111111]"
            >
              <Check className="h-4 w-4 text-[#E87A1E]" aria-hidden="true" />
              <span>{profileNotice}</span>
            </div>
          )}
          {profileError && (
            <p role="alert" className="text-xs font-medium text-[#C2410C]">
              {profileError}
            </p>
          )}

          <div className="rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="profile-photo-url"
                className="text-xs font-bold text-[#111111]"
              >
                Sidebar profile photo
              </label>
              <input
                ref={profileFileRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void handleProfilePhotoUpload(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => profileFileRef.current?.click()}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-sm border border-[#D4D4CE] bg-white px-3 py-1 text-xs font-semibold text-[#111111] hover:border-[#111111]"
              >
                <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Upload avatar</span>
              </button>
            </div>
            <input
              id="profile-photo-url"
              type="text"
              value={
                profileForm.photoUrl.startsWith('data:image/')
                  ? ''
                  : profileForm.photoUrl
              }
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, photoUrl: e.target.value }))
              }
              placeholder={
                profileForm.photoUrl.startsWith('data:image/')
                  ? 'Uploaded avatar image saved'
                  : 'https://example.com/avatar.jpg'
              }
              className="min-h-[38px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 text-sm text-[#111111]"
            />
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="block text-xs font-bold text-[#111111]"
            >
              Pablo&apos;s Home Page bio
            </label>
            <textarea
              id="profile-bio"
              rows={5}
              maxLength={1000}
              value={profileForm.bio}
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, bio: e.target.value }))
              }
              placeholder="Write your bio..."
              className="mt-1.5 w-full rounded-sm border border-[#D4D4CE] bg-white p-3.5 font-serif text-base text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="profile-now"
              className="block text-xs font-bold text-[#111111]"
            >
              Now page text
            </label>
            <textarea
              id="profile-now"
              rows={6}
              maxLength={2000}
              value={profileForm.nowText}
              onChange={(e) =>
                setProfileForm((prev) => ({ ...prev, nowText: e.target.value }))
              }
              placeholder="What are you focused on right now?"
              className="mt-1.5 w-full rounded-sm border border-[#D4D4CE] bg-white p-3.5 font-serif text-base text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={savingProfile}
            className="min-h-[42px] rounded-sm bg-[#E87A1E] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[#D46A12] disabled:opacity-60"
          >
            {savingProfile ? 'Saving...' : 'Save profile & Now'}
          </button>
        </form>
      )}

      {/* Tab 3: Subscribers */}
      {tab === 'subscribers' && (
        <div className="mt-8">
          <h2 className="text-lg font-bold tracking-tight text-[#111111]">
            Newsletter subscribers
          </h2>
          {loadingSubscribers ? (
            <p className="mt-3 text-sm text-[#555555]">Loading subscribers...</p>
          ) : subscribersError ? (
            <p role="alert" className="mt-3 text-xs text-[#C2410C]">
              {subscribersError}
            </p>
          ) : subscribers.length === 0 ? (
            <p className="mt-3 font-serif text-base text-[#555555]">
              No subscribers yet.
            </p>
          ) : (
            <ul className="mt-4 divide-y divide-[#E5E5E0] border-y border-[#E5E5E0]">
              {subscribers.map((sub) => (
                <li
                  key={sub.id}
                  className="flex items-center justify-between gap-4 py-3 text-sm"
                >
                  <span className="font-medium text-[#111111]">{sub.email}</span>
                  <span className="text-xs text-[#555555] tabular-nums">
                    {sub.createdAtLabel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
};
