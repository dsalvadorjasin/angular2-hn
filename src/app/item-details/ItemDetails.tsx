import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getItem, type Comment as CommentData } from '../shared/api';
import { CommentLink, ErrorMessage, Loader, sanitizedHtml, StoryDomain, StoryLink, UserLink } from '../shared/presentation';
import { useRequest } from '../shared/useRequest';

function Comment({ comment }: { comment: CommentData }) {
    const [collapsed, setCollapsed] = useState(false);
    if (comment.deleted) return <app-comment><div><div className="deleted-meta">
        <span className="collapse">[deleted]</span> | Comment Deleted
    </div></div></app-comment>;
    return <app-comment><div>
        <div className={collapsed ? 'meta meta-collapse' : 'meta'}>
            <span className="collapse" role="button" tabIndex={0} aria-expanded={!collapsed}
                onClick={() => setCollapsed(!collapsed)}
                onKeyDown={(event) => { if (event.key === 'Enter' || event.key === ' ') setCollapsed(!collapsed); }}
            >[{collapsed ? '+' : '-'}]</span>
            <UserLink name={comment.user} />
            <span className="time">{comment.time_ago}</span>
        </div>
        <div className="comment-tree"><div hidden={collapsed}>
            <p className="comment-text" dangerouslySetInnerHTML={sanitizedHtml(comment.content)} />
            <ul className="subtree">{comment.comments?.map((reply) => <li key={reply.id}><Comment comment={reply} /></li>)}</ul>
        </div></div>
    </div></app-comment>;
}

export default function ItemDetails() {
    const { id } = useParams();
    const navigate = useNavigate();
    const request = useCallback((signal: AbortSignal) => getItem(Number(id), signal), [id]);
    const result = useRequest(request);
    const story = result?.data;
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [id]);
    const voteCount = story?.poll?.reduce((total, option) => total + option.points, 0) ?? 0;
    return <app-item-details><div className="main-content">
        {!result && <Loader />}
        {result?.failed && <ErrorMessage message="Could not load item comments." />}
        {story && <div className="item">
            <div className="mobile item-header"><p className="title-block">
                <span className="back-button" onClick={() => navigate(-1)} /><StoryLink story={story} />
            </p></div>
            <div className={['laptop', (story.comments_count > 0 || story.type === 'job') && 'item-header', story.text && 'head-margin'].filter(Boolean).join(' ')}>
                <p><StoryLink story={story} /><StoryDomain story={story} /></p>
                <div className="subtext">
                    {story.type !== 'job' && <span>{story.points} points by <UserLink name={story.user} /></span>}
                    <span className={story.type === 'job' ? undefined : 'item-details'}>{story.type !== 'job' && ' '}{story.time_ago}
                        {story.type !== 'job' && <span> | <CommentLink story={story} /></span>}
                    </span>
                </div>
            </div>
            {story.poll && <div className="pollResults">
                {story.poll.map((option, index) => <div className="pollContent" key={index}>
                    <div dangerouslySetInnerHTML={sanitizedHtml(option.content)} />
                    <div className="subtext">{option.points} points</div>
                    <div className="pollBar" style={{ width: `${voteCount ? option.points / voteCount * 100 : 0}%` }} />
                </div>)}
            </div>}
            <p className="subject" dangerouslySetInnerHTML={sanitizedHtml(story.content)} />
            <ul className="comment-list">
                {story.comments?.map((comment) => <li key={comment.id}><Comment comment={comment} /></li>)}
            </ul>
        </div>}
    </div></app-item-details>;
}
