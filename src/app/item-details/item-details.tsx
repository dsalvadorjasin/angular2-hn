import { useCallback, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { BackButton } from '../shared/components/back-button';
import { ErrorMessage } from '../shared/components/error-message/error-message';
import { HtmlContent } from '../shared/components/html-content';
import { Loader } from '../shared/components/loader/loader';
import { StoryTitle } from '../shared/components/story-title';
import { formatCommentCount } from '../shared/format';
import { fetchItem } from '../shared/hackernews-api';
import type { ItemDetails } from '../shared/models/story';
import { useResource } from '../shared/use-resource';
import { CommentThread } from './comment/comment';

function Discussion({ item }: { item: ItemDetails }) {
    const isJob = item.type === 'job';
    const headingClasses = ['laptop', (item.comments_count > 0 || isJob) && 'item-header', item.text && 'head-margin'];

    return (
        <div className="item">
            <div className="mobile item-header">
                <p className="title-block"><BackButton /><StoryTitle item={item} /></p>
            </div>
            <div className={headingClasses.filter(Boolean).join(' ')}>
                <p><StoryTitle item={item} showDomain /></p>
                <div className="subtext">
                    {!isJob && <span>{item.points} points by <Link to={`/user/${encodeURIComponent(item.user ?? '')}`}>{item.user}</Link>{' '}</span>}
                    <span className={isJob ? undefined : 'item-details'}>
                        {item.time_ago}
                        {!isJob && <span> | <Link to={`/item/${item.id}`}>{formatCommentCount(item.comments_count)}</Link></span>}
                    </span>
                </div>
            </div>
            {item.type === 'poll' && (
                <div className="pollResults">
                    {item.pollResults.map((poll, index) => (
                        <div className="pollContent" key={index}>
                            <HtmlContent html={poll.content} />
                            <div className="subtext">{poll.points} points</div>
                            <div className="pollBar" style={{ width: `${item.pollVotesCount ? poll.points / item.pollVotesCount * 100 : 0}%` }} />
                        </div>
                    ))}
                </div>
            )}
            <HtmlContent as="p" className="subject" html={item.content} />
            <ul className="comment-list">
                {item.comments?.map(comment => <li key={comment.id}><CommentThread comment={comment} /></li>)}
            </ul>
        </div>
    );
}

export default function ItemPage() {
    const { id = '' } = useParams();
    const load = useCallback((signal: AbortSignal) => fetchItem(id, signal), [id]);
    const result = useResource(load);

    useEffect(() => { window.scrollTo(0, 0); }, [id]);

    return (
        <main className="item-page">
            <div className="main-content">
                {result.status === 'loading' && <Loader />}
                {result.status === 'error' && <ErrorMessage message="Could not load item comments." />}
                {result.status === 'ready' && <Discussion item={result.data} />}
            </div>
        </main>
    );
}
