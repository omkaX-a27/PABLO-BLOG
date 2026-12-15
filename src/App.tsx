import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { AdminView } from './components/AdminView';
import { LightboxModal } from './components/LightboxModal';
import { PostArticle } from './components/PostArticle';
import { SecondaryViews } from './components/SecondaryViews';
import { Sidebar } from './components/Sidebar';
import {
  addSubscriber,
  fetchSiteProfile,
  subscribeToPosts,
} from './lib/blogService';
import { auth, isAuthorizedAdmin } from './lib/firebase';
import type {
  ActiveView,
  BlogPost,
  PostPhoto,
  SiteProfile,
} from './types/blog';

const EMPTY_PROFILE: SiteProfile = {
  photoUrl: '',
  bio: '',
  nowText: '',
};

const VALID_VIEWS: ActiveView[] = [
  'essays',
  'ideas',
  'guides',
  'home',
  'archive',
  'now',
  'contact',
  'admin',
];

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [postsLoading, setPostsLoading] = useState(true);
  const [postsError, setPostsError] = useState<string | null>(null);

  const [profile, setProfile] = useState<SiteProfile>(EMPTY_PROFILE);

  const [activeView, setActiveView] = useState<ActiveView>('latest');
  const [selectedPostSlug, setSelectedPostSlug] = useState<string | null>(null);
  const [adminEditPostId, setAdminEditPostId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxPhoto, setLightboxPhoto] = useState<PostPhoto | null>(null);

  const [subscribedEmail, setSubscribedEmail] = useState<string | null>(null);
  const [subscribing, setSubscribing] = useState(false);
  const [subscribeError, setSubscribeError] = useState<string | null>(null);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Firestore real-time posts subscription (starts empty if DB has 0 docs)
  useEffect(() => {
    setPostsLoading(true);
    setPostsError(null);
    const unsubscribe = subscribeToPosts(
      (nextPosts) => {
        setPosts(nextPosts);
        setPostsLoading(false);
      },
      (err) => {
        setPostsError(err.message);
        setPostsLoading(false);
      }
    );
    return unsubscribe;
  }, []);

  // Load site profile settings if saved in Firestore
  useEffect(() => {
    fetchSiteProfile()
      .then((loaded) => {
        if (loaded) setProfile(loaded);
      })
      .catch(() => {
        // Leave default empty profile cleanly if unreadable/uncreated
      });
  }, []);

  // Sync URL pathname (/admin) and hash (#post/<slug>, #archive, etc.)
  useEffect(() => {
    const syncFromLocation = () => {
      const pathname = window.location.pathname.replace(/\/+$/, '');
      const hash = window.location.hash;

      if (pathname === '/admin' || hash === '#admin') {
        setActiveView('admin');
        setSelectedPostSlug(null);
        return;
      }

      if (hash.startsWith('#post/')) {
        const slug = hash.replace('#post/', '');
        setSelectedPostSlug(slug);
        setActiveView('post');
        return;
      }

      const cleaned = hash.replace('#', '') as ActiveView;
      if (VALID_VIEWS.includes(cleaned)) {
        setActiveView(cleaned);
        setSelectedPostSlug(null);
      } else {
        setActiveView('latest');
        setSelectedPostSlug(null);
      }
    };

    syncFromLocation();
    window.addEventListener('hashchange', syncFromLocation);
    window.addEventListener('popstate', syncFromLocation);
    return () => {
      window.removeEventListener('hashchange', syncFromLocation);
      window.removeEventListener('popstate', syncFromLocation);
    };
  }, []);

  const navigateTo = useCallback((view: ActiveView) => {
    setActiveView(view);
    setSelectedPostSlug(null);

    if (view === 'admin') {
      window.history.pushState(null, '', '/admin');
    } else if (view === 'latest') {
      window.history.pushState(null, '', '/');
    } else {
      window.history.pushState(null, '', `/#${view}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const openPost = useCallback((post: BlogPost) => {
    setSelectedPostSlug(post.slug);
    setActiveView('post');
    window.history.pushState(null, '', `/#post/${post.slug}`);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const openEditInAdmin = useCallback((post: BlogPost) => {
    setAdminEditPostId(post.id);
    setActiveView('admin');
    setSelectedPostSlug(null);
    window.history.pushState(null, '', '/admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleSubscribe = useCallback(async (email: string) => {
    setSubscribing(true);
    setSubscribeError(null);
    try {
      await addSubscriber(email);
      setSubscribedEmail(email);
    } catch (err) {
      setSubscribeError(
        err instanceof Error ? err.message : 'Unable to subscribe right now.'
      );
    } finally {
      setSubscribing(false);
    }
  }, []);

  const isAdmin = isAuthorizedAdmin(user);

  const topicSuggestions = useMemo(() => {
    const set = new Set<string>();
    for (const p of posts) {
      if (p.topicLabel.trim()) set.add(p.topicLabel.trim());
      else set.add(p.category);
    }
    return Array.from(set).slice(0, 8);
  }, [posts]);

  const streamPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (activeView === 'essays' && post.category !== 'Essays') return false;
      if (activeView === 'ideas' && post.category !== 'Ideas') return false;
      if (activeView === 'guides' && post.category !== 'Guides') return false;

      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.topicLabel.toLowerCase().includes(q) ||
        post.category.toLowerCase().includes(q) ||
        post.body.toLowerCase().includes(q)
      );
    });
  }, [posts, activeView, searchQuery]);

  const currentPost = useMemo(
    () => posts.find((p) => p.slug === selectedPostSlug) || null,
    [posts, selectedPostSlug]
  );

  const currentPostIndex = currentPost
    ? posts.findIndex((p) => p.id === currentPost.id)
    : -1;
  const newerPost = currentPostIndex > 0 ? posts[currentPostIndex - 1] : null;
  const olderPost =
    currentPostIndex >= 0 && currentPostIndex < posts.length - 1
      ? posts[currentPostIndex + 1]
      : null;

  const isFeedView =
    activeView === 'latest' ||
    activeView === 'essays' ||
    activeView === 'ideas' ||
    activeView === 'guides';

  const sectionHeadingMap: Record<'essays' | 'ideas' | 'guides', string> = {
    essays: 'Essays',
    ideas: 'Ideas',
    guides: 'Guides',
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#111111]">
      {/* Thin Warm Amber Top Accent Bar */}
      <div className="sticky top-0 z-50 h-1 w-full bg-[#E87A1E]" aria-hidden="true" />

      <div className="flex min-h-[calc(100vh-4px)] flex-col lg:flex-row">
        {/* Left Sticky Sidebar */}
        <Sidebar
          profilePhotoUrl={profile.photoUrl}
          activeView={activeView}
          searchQuery={searchQuery}
          topicSuggestions={topicSuggestions}
          subscribedEmail={subscribedEmail}
          subscribing={subscribing}
          subscribeError={subscribeError}
          isAdmin={isAdmin}
          onSearchChange={setSearchQuery}
          onNavigate={navigateTo}
          onSubscribe={handleSubscribe}
        />

        {/* Right Reading Column */}
        <main className="min-w-0 flex-1 bg-[#FFFFFF]">
          <div className="mx-auto max-w-[68ch] px-6 py-10 sm:px-10 lg:px-14 lg:py-14">
            {activeView === 'admin' ? (
              <AdminView
                authReady={authReady}
                user={user}
                posts={posts}
                profile={profile}
                initialEditPostId={adminEditPostId}
                onClearInitialEdit={() => setAdminEditPostId(null)}
                onViewPost={openPost}
                onProfileUpdated={setProfile}
              />
            ) : activeView === 'post' ? (
              postsLoading ? (
                <p className="font-serif text-base text-[#555555]">
                  Loading post...
                </p>
              ) : currentPost ? (
                <div>
                  <div className="mb-8 flex items-center justify-between border-b border-[#E5E5E0] pb-4">
                    <button
                      type="button"
                      onClick={() => navigateTo('latest')}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#555555] transition-colors hover:text-[#111111]"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Back to latest posts</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('archive')}
                      className="text-xs font-medium text-[#555555] underline decoration-[#D4D4CE] underline-offset-4 hover:text-[#111111]"
                    >
                      All posts
                    </button>
                  </div>

                  <PostArticle
                    post={currentPost}
                    isStandalone
                    isAdmin={isAdmin}
                    onSelectPost={openPost}
                    onEditPost={openEditInAdmin}
                    onZoomPhoto={setLightboxPhoto}
                  />

                  <nav
                    aria-label="Adjacent posts"
                    className="mt-12 grid grid-cols-1 gap-4 border-t border-[#E5E5E0] pt-8 sm:grid-cols-2"
                  >
                    {newerPost ? (
                      <button
                        type="button"
                        onClick={() => openPost(newerPost)}
                        className="group flex flex-col items-start text-left"
                      >
                        <span className="inline-flex items-center gap-1 text-xs text-[#555555]">
                          <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Newer post</span>
                        </span>
                        <span className="mt-1 text-sm font-bold text-[#111111] group-hover:text-[#E87A1E]">
                          {newerPost.title}
                        </span>
                      </button>
                    ) : (
                      <div />
                    )}

                    {olderPost ? (
                      <button
                        type="button"
                        onClick={() => openPost(olderPost)}
                        className="group flex flex-col items-end text-right"
                      >
                        <span className="inline-flex items-center gap-1 text-xs text-[#555555]">
                          <span>Older post</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                        <span className="mt-1 text-sm font-bold text-[#111111] group-hover:text-[#E87A1E]">
                          {olderPost.title}
                        </span>
                      </button>
                    ) : (
                      <div />
                    )}
                  </nav>
                </div>
              ) : (
                <div className="py-10">
                  <p className="font-serif text-lg text-[#555555]">
                    Post not found.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('latest')}
                    className="mt-4 text-xs font-semibold text-[#111111] underline decoration-[#E87A1E] underline-offset-4 hover:text-[#E87A1E]"
                  >
                    Return to blog
                  </button>
                </div>
              )
            ) : isFeedView ? (
              <div>
                {(activeView !== 'latest' || searchQuery.trim() !== '') && (
                  <div className="mb-10 flex flex-wrap items-baseline justify-between gap-3 border-b border-[#E5E5E0] pb-4">
                    <div>
                      <h1 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                        {searchQuery.trim()
                          ? `Search: “${searchQuery.trim()}”`
                          : sectionHeadingMap[activeView as 'essays' | 'ideas' | 'guides']}
                      </h1>
                      <p className="mt-1 text-xs text-[#555555] tabular-nums">
                        {streamPosts.length}{' '}
                        {streamPosts.length === 1 ? 'post' : 'posts'}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery('');
                        navigateTo('latest');
                      }}
                      className="text-xs font-semibold text-[#555555] underline decoration-[#D4D4CE] underline-offset-4 hover:text-[#111111]"
                    >
                      View all latest posts
                    </button>
                  </div>
                )}

                {postsLoading ? (
                  <p className="py-8 font-serif text-base text-[#555555]">
                    Loading posts...
                  </p>
                ) : postsError ? (
                  <div className="rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-6">
                    <p className="text-sm font-bold text-[#111111]">
                      Unable to load posts
                    </p>
                    <p className="mt-1 text-xs text-[#555555]">
                      Please refresh the page to reconnect.
                    </p>
                  </div>
                ) : streamPosts.length === 0 ? (
                  <div className="py-12">
                    {searchQuery.trim() ? (
                      <>
                        <p className="font-serif text-lg text-[#555555]">
                          No posts match “{searchQuery}”.
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            setSearchQuery('');
                            navigateTo('latest');
                          }}
                          className="mt-4 rounded-sm bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#E87A1E]"
                        >
                          Reset search
                        </button>
                      </>
                    ) : (
                      <>
                        <h1 className="text-2xl font-extrabold tracking-tight text-[#111111]">
                          No posts published yet
                        </h1>
                        <p className="mt-2 font-serif text-[17px] leading-relaxed text-[#555555]">
                          {activeView === 'latest'
                            ? 'This publication starts clean. Sign in at /admin to write and publish your first post.'
                            : `No posts have been published in ${sectionHeadingMap[activeView as 'essays' | 'ideas' | 'guides']} yet.`}
                        </p>
                        <button
                          type="button"
                          onClick={() => navigateTo('admin')}
                          className="mt-5 inline-flex min-h-[40px] items-center rounded-sm bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#E87A1E]"
                        >
                          Open /admin
                        </button>
                      </>
                    )}
                  </div>
                ) : (
                  <div className="space-y-12">
                    {streamPosts.map((post) => (
                      <PostArticle
                        key={post.id}
                        post={post}
                        isAdmin={isAdmin}
                        onSelectPost={openPost}
                        onEditPost={openEditInAdmin}
                        onZoomPhoto={setLightboxPhoto}
                      />
                    ))}
                  </div>
                )}

                {streamPosts.length > 0 && (
                  <div className="mt-10 flex items-center justify-between text-xs text-[#555555]">
                    <span>© {new Date().getFullYear()} Omkar Dutta · Kolkata</span>
                    <button
                      type="button"
                      onClick={() => navigateTo('archive')}
                      className="font-semibold text-[#111111] underline decoration-[#D4D4CE] underline-offset-4 hover:text-[#E87A1E]"
                    >
                      Browse full archive
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <SecondaryViews
                view={activeView}
                posts={posts}
                profile={profile}
                onSelectPost={openPost}
                onNavigate={navigateTo}
                onZoomPhoto={setLightboxPhoto}
              />
            )}
          </div>
        </main>
      </div>

      <LightboxModal
        photo={lightboxPhoto}
        onClose={() => setLightboxPhoto(null)}
      />
    </div>
  );
}
