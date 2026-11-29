import { Link } from 'react-router-dom';
import { formatCommentCount } from '../../shared/format';
import type { Story } from '../../shared/models/story';
import { useSettings } from '../../shared/settings';
import { StoryTitle } from '../../shared/components/story-title';

export function StoryRow({ item }: { item: Story }) {
    const { titleFontSize, listSpacing } = useSettings();
    const isJob = item.type === 'job';
    const itemPath = `/item/${item.id}`;
    const userPath = `/user/${encodeURIComponent(item.user ?? '')}`;
    const commentCount = formatCommentCount(item.comments_count);

    return (
        <div className="item-block">
            <div style={{ marginBottom: `${listSpacing}px` }}>
                <p><StoryTitle item={item} showDomain style={{ fontSize: `${titleFontSize}px` }} /></p>
                <div className="subtext-palm">
                    {!isJob && (
                        <div className="details">
                            <span className="name"><Link to={userPath}>{item.user}</Link></span>
                            <span className="right">{item.points} ★</span>
                        </div>
                    )}
                    <div className="details">
                        {!isJob && ' '}{item.time_ago}
                        {!isJob && <Link to={itemPath} className="comment-number"> • {commentCount}</Link>}
                    </div>
                </div>
                <div className="subtext-laptop">
                    {!isJob && <span>{item.points} points by <Link to={userPath}>{item.user}</Link>{' '}</span>}
                    <span className={isJob ? undefined : 'item-details'}>
                        {item.time_ago}
                        {!isJob && <span> | <Link to={itemPath}>{commentCount}</Link></span>}
                    </span>
                </div>
            </div>
        </div>
    );
}
