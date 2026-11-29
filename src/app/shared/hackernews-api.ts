import type { FeedType } from './models/feed-type.type';
import type { PollResult } from './models/poll-result';
import type { Item, ItemDetails, Story } from './models/story';
import type { User } from './models/user';

const baseUrl = 'https://node-hnapi.herokuapp.com';
const profileFallback = 'https://api.hnpwa.com/v0/user';

async function json<T>(response: Response): Promise<T> {
    if (!response.ok) throw new Error(`HN API returned HTTP ${response.status}`);
    return response.json();
}

async function request<T>(url: string, signal: AbortSignal): Promise<T> {
    return json<T>(await fetch(url, { signal }));
}

export function fetchFeed(feed: FeedType, page: number, signal: AbortSignal): Promise<Story[]> {
    return request(`${baseUrl}/${feed}?page=${page}`, signal);
}

export async function fetchItem(id: string, signal: AbortSignal): Promise<ItemDetails> {
    const item = await request<Item>(`${baseUrl}/item/${encodeURIComponent(id)}`, signal);
    const options = item.type === 'poll' ? item.poll ?? [] : [];
    const results = await Promise.allSettled(options.map((option, index) => {
        if (option && typeof option === 'object' && typeof option.points === 'number' && typeof option.content === 'string') {
            return option;
        }
        const optionId = Number.isInteger(option) ? option : item.id + index + 1;
        return request<PollResult>(`${baseUrl}/item/${optionId}`, signal);
    }));
    const pollResults = results.flatMap(result => result.status === 'fulfilled' ? [result.value] : []);

    return {
        ...item,
        pollResults,
        pollVotesCount: pollResults.reduce((total, result) => total + result.points, 0),
    };
}

export async function fetchUser(id: string, signal: AbortSignal): Promise<User> {
    const key = encodeURIComponent(id);
    try {
        return await request<User>(`${baseUrl}/user/${key}`, signal);
    } catch {
        signal.throwIfAborted();
        return request<User>(`${profileFallback}/${key}.json`, signal);
    }
}
