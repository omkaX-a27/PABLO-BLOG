import React, { useRef, useState } from 'react';
import { Check, Menu, Search, Sparkles, X } from 'lucide-react';
import { isSafeImageSrc } from '../lib/blogService';
import type { ActiveView } from '../types/blog';

interface SidebarProps {
  profilePhotoUrl: string;
  activeView: ActiveView;
  searchQuery: string;
  topicSuggestions: string[];
  subscribedEmail: string | null;
  subscribing: boolean;
  subscribeError: string | null;
  isAdmin: boolean;
  onSearchChange: (value: string) => void;
  onNavigate: (view: ActiveView) => void;
  onSubscribe: (email: string) => Promise<void>;
}

interface NavGroup {
  label: string;
  items: Array<{ view: ActiveView; label: string }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Learn',
    items: [
      { view: 'essays', label: 'Essays' },
      { view: 'ideas', label: 'Ideas' },
      { view: 'guides', label: 'Guides' },
      { view: 'archive', label: 'Archive' },
    ],
  },
  {
    label: 'Connect',
    items: [
      { view: 'home', label: "Pablo's Home Page" },
      { view: 'contact', label: 'Contact' },
    ],
  },
  {
    label: 'More Pablo',
    items: [
      { view: 'now', label: 'Now' },
      { view: 'admin', label: 'Admin' },
    ],
  },
];

export const Sidebar: React.FC<SidebarProps> = ({
  profilePhotoUrl,
  activeView,
  searchQuery,
  topicSuggestions,
  subscribedEmail,
  subscribing,
  subscribeError,
  isAdmin,
  onSearchChange,
  onNavigate,
  onSubscribe,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aiSearchOpen, setAiSearchOpen] = useState(false);
  const [emailInput, setEmailInput] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [avatarError, setAvatarError] = useState(false);
  const emailInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const validAvatar =
    profilePhotoUrl && isSafeImageSrc(profilePhotoUrl) && !avatarError;

  const handleSubscribeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = emailInput.trim();
    if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setLocalError('Please enter a valid email address.');
      return;
    }
    setLocalError(null);
    await onSubscribe(trimmed);
    setEmailInput('');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeView === 'post' || activeView === 'admin') {
      onNavigate('latest');
    }
  };

  const handleNavClick = (view: ActiveView) => {
    onNavigate(view);
    setMobileOpen(false);
  };

  const handleJumpToEmail = () => {
    emailInputRef.current?.focus();
    emailInputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  return (
    <aside
      aria-label="Blog sidebar"
      className="w-full shrink-0 border-b border-[#E5E5E0] bg-[#F7F7F5] lg:sticky lg:top-1 lg:h-[calc(100vh-4px)] lg:w-[296px] lg:overflow-y-auto lg:border-b-0 lg:border-r"
    >
      <div className="px-6 py-6 lg:px-7 lg:py-8">
        {/* 1. Top-Left Profile Holder + PABLO'S BLOG Title */}
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <button
              type="button"
              onClick={() => handleNavClick(isAdmin ? 'admin' : 'home')}
              title={isAdmin ? 'Manage profile in /admin' : "Pablo's Home Page"}
              aria-label="Pablo profile"
              className="relative h-14 w-14 shrink-0 overflow-hidden rounded-full border border-[#E5E5E0] bg-white focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E87A1E]"
            >
              {validAvatar ? (
                <img
                  src={profilePhotoUrl}
                  alt="Omkar Dutta (Pablo)"
                  referrerPolicy="no-referrer"
                  onError={() => setAvatarError(true)}
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full w-full items-center justify-center bg-[#1A1A1A] font-[family-name:var(--font-display)] text-lg font-bold text-white">
                  P
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => handleNavClick('latest')}
              className="text-left focus:outline-none focus-visible:underline"
            >
              <span className="block font-[family-name:var(--font-display)] text-[28px] font-bold uppercase leading-[0.95] tracking-tight text-[#111111]">
                PABLO&apos;S BLOG
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? 'Collapse sidebar menu' : 'Expand sidebar menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-md border border-[#E5E5E0] bg-white text-[#111111] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Collapsible on mobile, always visible on desktop */}
        <div className={`${mobileOpen ? 'mt-6 block' : 'hidden'} lg:mt-7 lg:block`}>
          {/* 2. Search Box */}
          <div className="border-t border-[#E5E5E0] pt-5">
            <form onSubmit={handleSearchSubmit} className="flex items-stretch gap-1.5">
              <label htmlFor="pablo-search" className="sr-only">
                Search posts
              </label>
              <input
                ref={searchInputRef}
                id="pablo-search"
                type="search"
                value={searchQuery}
                onChange={(e) => {
                  onSearchChange(e.target.value);
                  if (activeView === 'post' || activeView === 'admin') {
                    onNavigate('latest');
                  }
                }}
                placeholder="Search posts..."
                className="min-h-[38px] min-w-0 flex-1 rounded-sm border border-[#D4D4CE] bg-white px-3 py-1.5 text-sm text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Search"
                className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-sm bg-[#1A1A1A] px-3 text-white transition-colors hover:bg-[#333333] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E87A1E]"
              >
                <Search className="h-4 w-4" aria-hidden="true" />
              </button>
            </form>

            <button
              type="button"
              onClick={() => {
                setAiSearchOpen((prev) => !prev);
                searchInputRef.current?.focus();
              }}
              className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#555555] underline decoration-[#D4D4CE] underline-offset-4 transition-colors hover:text-[#111111] hover:decoration-[#111111]"
            >
              <Sparkles className="h-3 w-3 text-[#E87A1E]" aria-hidden="true" />
              <span>Or try my AI-powered search</span>
            </button>

            {aiSearchOpen && (
              <div className="mt-2.5 rounded-sm border border-[#E5E5E0] bg-white p-2.5">
                {topicSuggestions.length > 0 ? (
                  <>
                    <p className="text-[11px] font-medium text-[#555555]">
                      Published topics:
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-x-2.5 gap-y-1">
                      {topicSuggestions.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            onSearchChange(term);
                            if (activeView === 'post' || activeView === 'admin') {
                              onNavigate('latest');
                            }
                          }}
                          className="text-xs font-medium text-[#111111] underline decoration-[#E87A1E]/60 underline-offset-2 hover:text-[#D46A12]"
                        >
                          {term}
                        </button>
                      ))}
                      {searchQuery && (
                        <button
                          type="button"
                          onClick={() => onSearchChange('')}
                          className="text-xs text-[#555555] hover:text-[#111111]"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </>
                ) : (
                  <p className="text-[11px] text-[#555555]">
                    Type any word to filter posts once articles are published.
                  </p>
                )}
              </div>
            )}
          </div>

          {/* 3. Subscribe Block */}
          <div className="mt-6 border-t border-[#E5E5E0] pt-5">
            <button
              type="button"
              onClick={handleJumpToEmail}
              className="flex w-full flex-col items-center justify-center rounded-sm bg-[#E87A1E] px-4 py-3 text-center text-white transition-colors duration-150 hover:bg-[#D46A12] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#111111]"
            >
              <span className="text-sm font-bold leading-tight">
                Delivered every Sunday
              </span>
              <span className="mt-0.5 text-xs font-medium text-white/90">
                Click to sign up for free
              </span>
            </button>

            <div className="mt-4">
              <p className="text-xs font-bold text-[#111111]">
                Get the weekly digest
              </p>

              {subscribedEmail ? (
                <div
                  role="status"
                  className="mt-2 flex items-start gap-2 rounded-sm border border-[#E5E5E0] bg-white p-2.5 text-xs text-[#111111]"
                >
                  <Check
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#E87A1E]"
                    aria-hidden="true"
                  />
                  <span>
                    Subscribed as <strong>{subscribedEmail}</strong>.
                  </span>
                </div>
              ) : (
                <form onSubmit={handleSubscribeSubmit} noValidate className="mt-2 space-y-2">
                  <label htmlFor="sidebar-email" className="sr-only">
                    Email address
                  </label>
                  <input
                    ref={emailInputRef}
                    id="sidebar-email"
                    type="email"
                    value={emailInput}
                    onChange={(e) => {
                      setEmailInput(e.target.value);
                      if (localError) setLocalError(null);
                    }}
                    placeholder="you@domain.com"
                    autoComplete="email"
                    className="min-h-[38px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3 py-1.5 text-sm text-[#111111] placeholder:text-[#777777] focus:border-[#111111] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={subscribing}
                    className="min-h-[38px] w-full rounded-sm bg-[#1A1A1A] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#333333] disabled:opacity-60 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#E87A1E]"
                  >
                    {subscribing ? 'Subscribing...' : 'Subscribe'}
                  </button>
                  {(localError || subscribeError) && (
                    <p role="alert" className="text-xs text-[#C2410C]">
                      {localError || subscribeError}
                    </p>
                  )}
                </form>
              )}
            </div>
          </div>

          {/* 4. Sidebar Navigation Groups */}
          <nav
            aria-label="Sidebar sections"
            className="mt-6 space-y-5 border-t border-[#E5E5E0] pt-5"
          >
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <h2 className="text-xs font-bold tracking-wide text-[#111111]">
                  {group.label}
                </h2>
                <ul className="mt-2 space-y-1.5">
                  {group.items.map((item) => {
                    const isActive = activeView === item.view;
                    return (
                      <li key={item.view}>
                        <button
                          type="button"
                          onClick={() => handleNavClick(item.view)}
                          className={`text-left text-sm transition-colors hover:text-[#111111] hover:underline hover:underline-offset-4 ${
                            isActive
                              ? 'font-semibold text-[#E87A1E] underline decoration-[#E87A1E] underline-offset-4'
                              : 'font-normal text-[#555555]'
                          }`}
                        >
                          {item.label}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </nav>
        </div>
      </div>
    </aside>
  );
};
