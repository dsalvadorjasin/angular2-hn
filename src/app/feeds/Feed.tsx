import { useCallback, useEffect } from 'react';
import { NavLink, useParams } from 'react-router-dom';
import { getFeed, type FeedType, type Story } from '../shared/api';
import { CommentLink, ErrorMessage, Loader, StoryDomain, StoryLink, UserLink } from '../shared/presentation';
import { useSettings } from '../shared/settings';
import { useRequest } from '../shared/useRequest';

function FeedItem({ story }: { story: Story }) {
    const { titleFontSize, listSpacing } = useSettings();
    const isJob = story.type === 'job';
    return <item className="item-block"><div style={{ marginBottom: `${listSpacing}px` }}>
        <p><StoryLink story={story} fontSize={titleFontSize} /><StoryDomain story={story} /></p>
        <div className="subtext-palm">
            {!isJob && <div className="details">
                <span className="name"><UserLink name={story.user} /></span>
                <span className="right">{story.points} ★</span>
            </div>}
            <div className="details">{story.time_ago}{!isJob && <CommentLink story={story} mobile />}</div>
        </div>
        <div className="subtext-laptop">
            {!isJob && <span>{story.points} points by <UserLink name={story.user} /></span>}
            <span className={isJob ? undefined : 'item-details'}>{!isJob && ' '}{story.time_ago}
                {!isJob && <span> | <CommentLink story={story} /></span>}
            </span>
        </div>
    </div></item>;
}

export function Feed({ feed }: { feed: FeedType }) {
    const { page } = useParams();
    const pageNum = page ? Number(page) : 1;
    const request = useCallback((signal: AbortSignal) => getFeed(feed, pageNum, signal), [feed, pageNum]);
    const result = useRequest(request);
    const items = result?.data;
    useEffect(() => {
        if (items) window.scrollTo(0, 0);
    }, [items]);
    return <app-feed><div className="main-content">
        {!result && <Loader />}
        {result?.failed && <ErrorMessage message={`Could not load ${feed} stories.`} />}
        {items && <div>
            {feed === 'jobs' && <p className="job-header">
                These are jobs at startups that were funded by Y Combinator. You can also get a job at a YC startup through <a href="https://triplebyte.com/?ref=yc_jobs">Triplebyte</a>.
            </p>}
            <ol className={feed === 'jobs' ? undefined : 'list-margin'} start={(pageNum - 1) * 30 + 1}>
                {items.map((story) => <li key={story.id} className="post"><FeedItem story={story} /></li>)}
            </ol>
            <div className="nav">
                {pageNum !== 1 && <NavLink to={`/${feed}/${pageNum - 1}`} className="prev">‹ Prev</NavLink>}
                {items.length === 30 && <NavLink to={`/${feed}/${pageNum + 1}`} className="more">More ›</NavLink>}
            </div>
        </div>}
    </div></app-feed>;
}
