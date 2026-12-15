import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import type {
  BlogPost,
  PostCategory,
  PostDraftInput,
  SiteProfile,
  SubscriberRecord,
} from '../types/blog';
import { db, handleFirestoreError, OperationType } from './firebase';

const POSTS_COLLECTION = 'posts';
const SUBSCRIBERS_COLLECTION = 'subscribers';
const SITE_SETTINGS_COLLECTION = 'siteSettings';
const PROFILE_DOC_ID = 'profile';

export function sanitizeSlug(raw: string): string {
  const cleaned = raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 180);
  return cleaned || `post-${Date.now()}`;
}

export function isSafeImageSrc(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('https://') || trimmed.startsWith('http://')) return true;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(jpeg|jpg|png|webp|gif);base64,/i.test(trimmed)) return true;
  return false;
}

export function estimateReadTime(body: string): number {
  const words = body.trim().split(/\s+/).filter(Boolean).length;
  return Math.min(120, Math.max(1, Math.round(words / 210)));
}

export function formatPublishedDate(date = new Date()): string {
  return date.toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  return Date.now();
}

function mapDocToPost(id: string, data: Record<string, unknown>): BlogPost {
  const category =
    data.category === 'Essays' ||
    data.category === 'Ideas' ||
    data.category === 'Guides'
      ? (data.category as PostCategory)
      : 'Essays';

  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    slug: typeof data.slug === 'string' ? data.slug : id,
    category,
    topicLabel: typeof data.topicLabel === 'string' ? data.topicLabel : '',
    body: typeof data.body === 'string' ? data.body : '',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
    captionLabel: typeof data.captionLabel === 'string' ? data.captionLabel : '',
    caption: typeof data.caption === 'string' ? data.caption : '',
    publishedDate:
      typeof data.publishedDate === 'string' ? data.publishedDate : '',
    readTimeMinutes:
      typeof data.readTimeMinutes === 'number' ? data.readTimeMinutes : 1,
    authorUid: typeof data.authorUid === 'string' ? data.authorUid : '',
    createdAtMs: timestampToMs(data.createdAt),
    updatedAtMs: timestampToMs(data.updatedAt),
  };
}

export function subscribeToPosts(
  onData: (posts: BlogPost[]) => void,
  onError: (err: Error) => void
): Unsubscribe {
  const postsQuery = query(
    collection(db, POSTS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(50)
  );

  return onSnapshot(
    postsQuery,
    (snapshot) => {
      const items = snapshot.docs.map((docSnap) =>
        mapDocToPost(docSnap.id, docSnap.data() as Record<string, unknown>)
      );
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, POSTS_COLLECTION);
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error('Failed to load posts'));
      }
    }
  );
}

export async function createBlogPost(
  authorUid: string,
  input: PostDraftInput
): Promise<string> {
  const slug = sanitizeSlug(input.slug || input.title);
  const title = input.title.trim().slice(0, 200);
  const body = input.body.trim().slice(0, 50000);
  const topicLabel = input.topicLabel.trim().slice(0, 100);
  const photoUrl = input.photoUrl.trim().slice(0, 250000);
  const captionLabel = input.captionLabel.trim().slice(0, 120);
  const caption = input.caption.trim().slice(0, 400);

  if (!title) throw new Error('Title is required.');
  if (!body) throw new Error('Post body is required.');
  if (photoUrl && !isSafeImageSrc(photoUrl)) {
    throw new Error('Photo URL must use https://, http://, or a valid image upload.');
  }

  const docId = `${slug.slice(0, 80)}-${Date.now().toString(36)}`.replace(/[^a-zA-Z0-9_-]/g, '-');
  const postRef = doc(db, POSTS_COLLECTION, docId);

  try {
    await setDoc(postRef, {
      title,
      slug,
      category: input.category,
      topicLabel,
      body,
      photoUrl,
      captionLabel,
      caption,
      publishedDate: formatPublishedDate(new Date()),
      readTimeMinutes: estimateReadTime(body),
      authorUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docId;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `${POSTS_COLLECTION}/${docId}`);
  }
}

export async function updateBlogPost(
  postId: string,
  input: PostDraftInput
): Promise<void> {
  const slug = sanitizeSlug(input.slug || input.title);
  const title = input.title.trim().slice(0, 200);
  const body = input.body.trim().slice(0, 50000);
  const topicLabel = input.topicLabel.trim().slice(0, 100);
  const photoUrl = input.photoUrl.trim().slice(0, 250000);
  const captionLabel = input.captionLabel.trim().slice(0, 120);
  const caption = input.caption.trim().slice(0, 400);

  if (!title) throw new Error('Title is required.');
  if (!body) throw new Error('Post body is required.');
  if (photoUrl && !isSafeImageSrc(photoUrl)) {
    throw new Error('Photo URL must use https://, http://, or a valid image upload.');
  }

  const postRef = doc(db, POSTS_COLLECTION, postId);

  try {
    await updateDoc(postRef, {
      title,
      slug,
      category: input.category,
      topicLabel,
      body,
      photoUrl,
      captionLabel,
      caption,
      readTimeMinutes: estimateReadTime(body),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `${POSTS_COLLECTION}/${postId}`);
  }
}

export async function deleteBlogPost(postId: string): Promise<void> {
  const postRef = doc(db, POSTS_COLLECTION, postId);
  try {
    await deleteDoc(postRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `${POSTS_COLLECTION}/${postId}`);
  }
}

export async function fetchSiteProfile(): Promise<SiteProfile | null> {
  const profileRef = doc(db, SITE_SETTINGS_COLLECTION, PROFILE_DOC_ID);
  try {
    const snap = await getDoc(profileRef);
    if (!snap.exists()) return null;
    const data = snap.data() as Record<string, unknown>;
    return {
      photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : '',
      bio: typeof data.bio === 'string' ? data.bio : '',
      nowText: typeof data.nowText === 'string' ? data.nowText : '',
    };
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.GET,
      `${SITE_SETTINGS_COLLECTION}/${PROFILE_DOC_ID}`
    );
  }
}

export async function saveSiteProfile(profile: SiteProfile): Promise<void> {
  const profileRef = doc(db, SITE_SETTINGS_COLLECTION, PROFILE_DOC_ID);
  const photoUrl = profile.photoUrl.trim().slice(0, 250000);
  if (photoUrl && !isSafeImageSrc(photoUrl)) {
    throw new Error('Profile photo must be an https:// URL or uploaded image.');
  }

  try {
    await setDoc(
      profileRef,
      {
        photoUrl,
        bio: profile.bio.trim().slice(0, 1000),
        nowText: profile.nowText.trim().slice(0, 2000),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.WRITE,
      `${SITE_SETTINGS_COLLECTION}/${PROFILE_DOC_ID}`
    );
  }
}

export async function addSubscriber(email: string): Promise<void> {
  const normalized = email.trim().toLowerCase().slice(0, 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error('Please enter a valid email address.');
  }
  const subId = `sub-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const subRef = doc(db, SUBSCRIBERS_COLLECTION, subId);

  try {
    await setDoc(subRef, {
      email: normalized,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(
      error,
      OperationType.CREATE,
      `${SUBSCRIBERS_COLLECTION}/${subId}`
    );
  }
}

export async function fetchSubscribers(): Promise<SubscriberRecord[]> {
  const q = query(
    collection(db, SUBSCRIBERS_COLLECTION),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  try {
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      const ms = timestampToMs(data.createdAt);
      return {
        id: d.id,
        email: typeof data.email === 'string' ? data.email : '',
        createdAtLabel: new Date(ms).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        }),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, SUBSCRIBERS_COLLECTION);
  }
}

/**
 * Compresses an uploaded local image file onto an offscreen canvas so the resulting
 * base64 JPEG stays well under the 250KB Firestore document field bound.
 */
export function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please select a valid image file.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image file.'));
    reader.onload = () => {
      const dataUrl = reader.result;
      if (typeof dataUrl !== 'string') {
        reject(new Error('Invalid image file data.'));
        return;
      }

      const img = new Image();
      img.onerror = () => reject(new Error('Unsupported image format.'));
      img.onload = () => {
        const maxDim = 1200;
        let width = img.naturalWidth;
        let height = img.naturalHeight;

        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas compression unavailable.'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        let quality = 0.82;
        let result = canvas.toDataURL('image/jpeg', quality);
        while (result.length > 220000 && quality > 0.35) {
          quality -= 0.12;
          result = canvas.toDataURL('image/jpeg', quality);
        }

        if (result.length > 245000) {
          reject(new Error('Image is still too large after compression. Please use a smaller file or paste an image URL.'));
          return;
        }

        resolve(result);
      };
      img.src = dataUrl;
    };
    reader.readAsDataURL(file);
  });
}
