export const feedTypes = ['news', 'newest', 'show', 'ask', 'jobs'] as const;
export type FeedType = (typeof feedTypes)[number];
