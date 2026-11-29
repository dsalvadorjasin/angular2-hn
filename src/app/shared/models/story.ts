import type { Comment } from './comment';
import type { PollResult } from './poll-result';

export interface Story {
    id: number;
    title: string;
    points: number | null;
    user: string | null;
    time: number;
    time_ago: string;
    type: string;
    url?: string;
    domain?: string | null;
    comments_count: number;
}

export interface Item extends Story {
    content?: string;
    text?: string;
    comments?: Comment[];
    poll?: (number | PollResult | null)[];
}

export interface ItemDetails extends Item {
    pollResults: PollResult[];
    pollVotesCount: number;
}
