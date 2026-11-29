export function formatCommentCount(count: number): string {
    return count > 0 ? `${count} ${count === 1 ? 'comment' : 'comments'}` : 'discuss';
}

export function externalUrl(url?: string): string | undefined {
    return url && /^https?:\/\//i.test(url) ? url : undefined;
}
