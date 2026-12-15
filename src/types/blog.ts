export type PostCategory = 'Essays' | 'Ideas' | 'Guides';

export type ActiveView =
  | 'latest'
  | 'post'
  | 'essays'
  | 'ideas'
  | 'guides'
  | 'home'
  | 'archive'
  | 'now'
  | 'contact'
  | 'admin';

export interface PostPhoto {
  id: string;
  src: string;
  alt: string;
  microLabel: string;
  caption: string;
  date: string;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  category: PostCategory;
  topicLabel: string;
  body: string;
  photoUrl: string;
  captionLabel: string;
  caption: string;
  publishedDate: string;
  readTimeMinutes: number;
  authorUid: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface PostDraftInput {
  title: string;
  slug: string;
  category: PostCategory;
  topicLabel: string;
  body: string;
  photoUrl: string;
  captionLabel: string;
  caption: string;
}

export interface SiteProfile {
  photoUrl: string;
  bio: string;
  nowText: string;
}

export interface SubscriberRecord {
  id: string;
  email: string;
  createdAtLabel: string;
}
