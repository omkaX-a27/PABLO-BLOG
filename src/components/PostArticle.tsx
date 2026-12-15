import React, { useState } from 'react';
import { Check, Link2, Pencil } from 'lucide-react';
import { isSafeImageSrc } from '../lib/blogService';
import type { BlogPost, PostPhoto } from '../types/blog';
import { PostPhotoFigure } from './PostPhoto';

interface PostArticleProps {
  post: BlogPost;
  isStandalone?: boolean;
  isAdmin?: boolean;
  onSelectPost: (post: BlogPost) => void;
  onEditPost?: (post: BlogPost) => void;
  onZoomPhoto: (photo: PostPhoto) => void;
}

export const PostArticle: React.FC<PostArticleProps> = ({
  post,
  isStandalone = false,
  isAdmin = false,
  onSelectPost,
  onEditPost,
  onZoomPhoto,
}) => {
  const [copied, setCopied] = useState(false);

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/#post/${post.slug}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Ignore clipboard failures
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const blocks = post.body
    .split(/\n{2,}/)
    .map((chunk) => chunk.trim())
    .filter(Boolean);

  const hasValidPhoto = Boolean(post.photoUrl && isSafeImageSrc(post.photoUrl));
  const postPhoto: PostPhoto | null = hasValidPhoto
    ? {
        id: post.id,
        src: post.photoUrl,
        alt: post.caption || post.title,
        microLabel: post.captionLabel,
        caption: post.caption,
        date: post.publishedDate,
      }
    : null;

  return (
    <article className={isStandalone ? '' : 'border-b border-[#E5E5E0] pb-12'}>
      <header>
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#555555] tabular-nums">
          <span>{post.publishedDate}</span>
          <span aria-hidden="true">·</span>
          <span>{post.category}</span>
          {post.topicLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span>{post.topicLabel}</span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{post.readTimeMinutes} min read</span>
        </div>

        <h2
          className={`headline-balance mt-2.5 font-extrabold tracking-tight text-[#111111] ${
            isStandalone
              ? 'text-3xl leading-[1.12] sm:text-[38px]'
              : 'text-2xl leading-[1.16] sm:text-[30px]'
          }`}
        >
          {isStandalone ? (
            post.title
          ) : (
            <button
              type="button"
              onClick={() => onSelectPost(post)}
              className="text-left transition-colors hover:text-[#E87A1E] focus:outline-none focus-visible:underline"
            >
              {post.title}
            </button>
          )}
        </h2>
      </header>

      {postPhoto && <PostPhotoFigure photo={postPhoto} onZoom={onZoomPhoto} />}

      <div className="mt-5 space-y-5">
        {blocks.map((block, idx) => {
          if (block.startsWith('## ')) {
            return (
              <h3
                key={idx}
                className="pt-2 text-xl font-bold tracking-tight text-[#111111]"
              >
                {block.slice(3).trim()}
              </h3>
            );
          }

          return (
            <p
              key={idx}
              className="whitespace-pre-line font-serif text-[18px] leading-[1.75] text-[#111111]"
            >
              {block}
            </p>
          );
        })}
      </div>

      <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 pt-2 text-xs text-[#555555]">
        <div className="flex items-center gap-4">
          {!isStandalone && (
            <button
              type="button"
              onClick={() => onSelectPost(post)}
              className="font-semibold text-[#111111] underline decoration-[#D4D4CE] underline-offset-4 transition-colors hover:text-[#E87A1E] hover:decoration-[#E87A1E]"
            >
              Permalink
            </button>
          )}

          {isAdmin && onEditPost && (
            <button
              type="button"
              onClick={() => onEditPost(post)}
              className="inline-flex items-center gap-1 font-medium text-[#555555] transition-colors hover:text-[#E87A1E]"
            >
              <Pencil className="h-3 w-3" aria-hidden="true" />
              <span>Edit post</span>
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopyLink}
          className="inline-flex items-center gap-1.5 font-medium text-[#555555] transition-colors hover:text-[#111111]"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#E87A1E]" aria-hidden="true" />
              <span className="text-[#111111]">Copied link</span>
            </>
          ) : (
            <>
              <Link2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Copy link</span>
            </>
          )}
        </button>
      </footer>
    </article>
  );
};
