import React, { useState } from 'react';
import { Check } from 'lucide-react';
import { isSafeImageSrc } from '../lib/blogService';
import type { ActiveView, BlogPost, PostPhoto, SiteProfile } from '../types/blog';
import { PostPhotoFigure } from './PostPhoto';

interface SecondaryViewsProps {
  view: ActiveView;
  posts: BlogPost[];
  profile: SiteProfile;
  onSelectPost: (post: BlogPost) => void;
  onNavigate: (view: ActiveView) => void;
  onZoomPhoto: (photo: PostPhoto) => void;
}

export const SecondaryViews: React.FC<SecondaryViewsProps> = ({
  view,
  posts,
  profile,
  onSelectPost,
  onNavigate,
  onZoomPhoto,
}) => {
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSent, setContactSent] = useState(false);

  if (view === 'archive') {
    return (
      <div>
        <header className="border-b border-[#E5E5E0] pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
            Archive
          </h1>
          <p className="mt-2 font-serif text-[17px] text-[#555555]">
            Published posts in chronological order.
          </p>
        </header>

        {posts.length === 0 ? (
          <div className="py-12">
            <p className="font-serif text-[17px] text-[#555555]">
              No posts have been published yet.
            </p>
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="mt-3 text-xs font-semibold text-[#111111] underline decoration-[#E87A1E] underline-offset-4 hover:text-[#E87A1E]"
            >
              Open /admin to write the first post
            </button>
          </div>
        ) : (
          <ul className="mt-4 divide-y divide-[#E5E5E0]">
            {posts.map((post) => (
              <li
                key={post.id}
                className="flex flex-col justify-between gap-1.5 py-4 sm:flex-row sm:items-baseline sm:gap-6"
              >
                <button
                  type="button"
                  onClick={() => onSelectPost(post)}
                  className="text-left text-base font-bold text-[#111111] transition-colors hover:text-[#E87A1E]"
                >
                  {post.title}
                </button>
                <div className="flex shrink-0 items-center gap-2 text-xs text-[#555555] tabular-nums">
                  <span>{post.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{post.publishedDate}</span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }

  if (view === 'home') {
    const validAvatar = profile.photoUrl && isSafeImageSrc(profile.photoUrl);

    return (
      <div>
        <header className="border-b border-[#E5E5E0] pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
            Pablo&apos;s Home Page
          </h1>
          <p className="mt-2 font-serif text-[17px] text-[#555555]">
            Omkar Dutta · Kolkata, India
          </p>
        </header>

        {profile.bio ? (
          <div className="mt-6 space-y-5 font-serif text-[18px] leading-[1.75] text-[#111111]">
            {profile.bio
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
          </div>
        ) : (
          <p className="mt-6 font-serif text-[17px] text-[#555555]">
            Bio not set yet. Update it in{' '}
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="font-semibold text-[#111111] underline decoration-[#E87A1E] underline-offset-4 hover:text-[#E87A1E]"
            >
              /admin
            </button>
            .
          </p>
        )}

        {validAvatar && (
          <div className="max-w-sm">
            <PostPhotoFigure
              photo={{
                id: 'profile-home',
                src: profile.photoUrl,
                alt: 'Omkar Dutta',
                microLabel: 'PROFILE',
                caption: 'Omkar Dutta',
                date: '',
              }}
              onZoom={onZoomPhoto}
            />
          </div>
        )}

        <div className="mt-8 flex flex-wrap gap-4 border-t border-[#E5E5E0] pt-6 text-sm">
          <button
            type="button"
            onClick={() => onNavigate('latest')}
            className="font-semibold text-[#111111] underline decoration-[#E87A1E] underline-offset-4 hover:text-[#E87A1E]"
          >
            Read latest posts
          </button>
          <button
            type="button"
            onClick={() => onNavigate('now')}
            className="font-semibold text-[#555555] underline decoration-[#D4D4CE] underline-offset-4 hover:text-[#111111]"
          >
            Now
          </button>
        </div>
      </div>
    );
  }

  if (view === 'now') {
    return (
      <div>
        <header className="border-b border-[#E5E5E0] pb-6">
          <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
            Now
          </h1>
        </header>

        {profile.nowText ? (
          <div className="mt-6 space-y-5 font-serif text-[18px] leading-[1.75] text-[#111111]">
            {profile.nowText
              .split(/\n{2,}/)
              .map((p) => p.trim())
              .filter(Boolean)
              .map((para, i) => (
                <p key={i} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
          </div>
        ) : (
          <p className="mt-6 font-serif text-[17px] text-[#555555]">
            Nothing posted on the Now page yet. Add your current focus in{' '}
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="font-semibold text-[#111111] underline decoration-[#E87A1E] underline-offset-4 hover:text-[#E87A1E]"
            >
              /admin
            </button>
            .
          </p>
        )}
      </div>
    );
  }

  // Contact view
  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !contactEmail.trim() || !contactMessage.trim()) {
      return;
    }
    setContactSent(true);
    setContactName('');
    setContactEmail('');
    setContactMessage('');
  };

  return (
    <div>
      <header className="border-b border-[#E5E5E0] pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-[#111111]">
          Contact
        </h1>
        <p className="mt-2 font-serif text-[17px] text-[#555555]">
          Send a note directly to Pablo.
        </p>
      </header>

      {contactSent ? (
        <div
          role="status"
          className="mt-8 flex items-start gap-3 rounded-sm border border-[#E5E5E0] bg-[#F7F7F5] p-5 text-sm text-[#111111]"
        >
          <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#E87A1E]" aria-hidden="true" />
          <div>
            <p className="font-bold">Message sent.</p>
            <p className="mt-1 font-serif text-[15px] text-[#555555]">
              Thank you for reaching out.
            </p>
            <button
              type="button"
              onClick={() => setContactSent(false)}
              className="mt-3 text-xs font-semibold text-[#111111] underline underline-offset-4 hover:text-[#E87A1E]"
            >
              Send another note
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleContactSubmit} className="mt-8 max-w-lg space-y-4">
          <div>
            <label htmlFor="contact-name" className="block text-xs font-bold text-[#111111]">
              Your name
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="contact-email" className="block text-xs font-bold text-[#111111]">
              Email address
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              className="mt-1.5 min-h-[42px] w-full rounded-sm border border-[#D4D4CE] bg-white px-3.5 text-sm text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="contact-message" className="block text-xs font-bold text-[#111111]">
              Message
            </label>
            <textarea
              id="contact-message"
              rows={5}
              required
              value={contactMessage}
              onChange={(e) => setContactMessage(e.target.value)}
              className="mt-1.5 w-full rounded-sm border border-[#D4D4CE] bg-white p-3.5 font-serif text-base text-[#111111] focus:border-[#111111] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="min-h-[42px] rounded-sm bg-[#1A1A1A] px-5 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#E87A1E]"
          >
            Send message
          </button>
        </form>
      )}
    </div>
  );
};
