export function formatCommentCount(count: number) {
    if (count > 0) return count === 1 ? '1 comment' : `${count} comments`;
    return 'discuss';
}
