import { useCallback, useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ErrorMessage } from '../../shared/components/error-message/error-message';
import { Loader } from '../../shared/components/loader/loader';
import { fetchFeed } from '../../shared/hackernews-api';
import type { FeedType } from '../../shared/models/feed-type.type';
import { useResource } from '../../shared/use-resource';
import { StoryRow } from '../item/item';

const pageSize = 30;

export function Feed({ feedType }: { feedType: FeedType }) {
    const { page } = useParams();
    const pageNum = Number(page ?? 1);
    const load = useCallback((signal: AbortSignal) => fetchFeed(feedType, pageNum, signal), [feedType, pageNum]);
    const result = useResource(load);
    const listStart = (pageNum - 1) * pageSize + 1;
    const isJobFeed = feedType === 'jobs';

    useEffect(() => {
        if (result.status === 'ready') window.scrollTo(0, 0);
    }, [result]);

    return (
        <main className="feed-page">
            <div className="main-content">
                {result.status === 'loading' && <Loader />}
                {result.status === 'error' && <ErrorMessage message={`Could not load ${feedType} stories.`} />}
                {result.status === 'ready' && (
                    <div>
                        {isJobFeed && <p className="job-header">
                            These are jobs at startups that were funded by Y Combinator.
                            {' You can also get a job at a YC startup through '}<a href="https://triplebyte.com/?ref=yc_jobs">Triplebyte</a>.
                        </p>}
                        <ol className={isJobFeed ? undefined : 'list-margin'} start={listStart}>
                            {result.data.map(item => <li className="post" key={item.id}><StoryRow item={item} /></li>)}
                        </ol>
                        <div className="nav">
                            {listStart !== 1 && <Link to={`/${feedType}/${pageNum - 1}`} className="prev">‹ Prev</Link>}
                            {result.data.length === pageSize && <Link to={`/${feedType}/${pageNum + 1}`} className="more">More ›</Link>}
                        </div>
                    </div>
                )}
            </div>
        </main>
    );
}
