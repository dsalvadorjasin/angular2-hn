const hnApi = 'https://node-hnapi.herokuapp.com';
const profileApi = 'https://api.hnpwa.com';

export const feedTypes = ['news', 'newest', 'show', 'ask', 'jobs'] as const;
export type FeedType = (typeof feedTypes)[number];

export interface Story {
    id: number;
    title: string;
    url: string;
    domain?: string;
    type: string;
    user: string | null;
    points: number | null;
    time_ago: string;
    comments_count: number;
}

export interface Comment {
    id: number;
    user: string;
    time_ago: string;
    content: string;
    deleted: boolean;
    comments: Comment[];
}

interface PollResult {
    points: number;
    content: string;
}

interface ItemResponse extends Story {
    content?: string;
    text?: string;
    comments?: Comment[];
    poll?: number[];
}

export type Item = Omit<ItemResponse, 'poll'> & { poll?: PollResult[] };

export interface User {
    id: string;
    karma: number;
    created: string;
    about?: string;
}

async function getJson<T>(url: string, signal: AbortSignal): Promise<T> {
    const response = await fetch(url, { signal });
    if (!response.ok) throw new Error(`Request failed: ${response.status}`);
    return response.json() as Promise<T>;
}

export function getFeed(feed: FeedType, page: number, signal: AbortSignal) {
    return getJson<Story[]>(`${hnApi}/${feed}?page=${page}`, signal);
}

export async function getItem(id: number, signal: AbortSignal): Promise<Item> {
    const item = await getJson<ItemResponse | null>(`${hnApi}/item/${id}`, signal);
    if (!item || item.id !== id || 'error' in item) throw new Error('Item unavailable');
    const { poll, ...story } = item;
    if (story.type !== 'poll' || !poll) return story;
    const results = await Promise.all(poll.map((_, i) => getJson<PollResult>(`${hnApi}/item/${story.id + i + 1}`, signal)));
    return { ...story, poll: results };
}

export async function getUser(id: string, signal: AbortSignal): Promise<User> {
    const userId = encodeURIComponent(id);
    try {
        const user = await getJson<User>(`${hnApi}/user/${userId}`, signal);
        if (user?.id !== id) throw new Error('Profile unavailable');
        return user;
    } catch (error) {
        if (signal.aborted) throw error;
        const user = await getJson<User>(`${profileApi}/v0/user/${userId}.json`, signal);
        if (user?.id !== id) throw new Error('Profile unavailable');
        return user;
    }
}
