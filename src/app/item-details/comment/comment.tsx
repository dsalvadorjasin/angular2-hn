import { useState } from 'react';
import { Link } from 'react-router-dom';
import { HtmlContent } from '../../shared/components/html-content';
import type { Comment } from '../../shared/models/comment';

export function CommentThread({ comment }: { comment: Comment }) {
    const [collapsed, setCollapsed] = useState(false);

    if (comment.deleted) return (
        <div className="comment">
            <div className="deleted-meta"><span className="collapse">[deleted]</span> | Comment Deleted</div>
        </div>
    );

    return (
        <div className="comment">
            <div className={collapsed ? 'meta meta-collapse' : 'meta'}>
                <button type="button" className="collapse" aria-expanded={!collapsed}
                    onClick={() => setCollapsed(value => !value)}>[{collapsed ? '+' : '-'}]</button>
                <Link to={`/user/${encodeURIComponent(comment.user)}`}>{comment.user}</Link>
                <span className="time">{comment.time_ago}</span>
            </div>
            <div className="comment-tree">
                <div hidden={collapsed}>
                    <HtmlContent as="p" className="comment-text" html={comment.content} />
                    <ul className="subtree">
                        {comment.comments?.map(reply => <li key={reply.id}><CommentThread comment={reply} /></li>)}
                    </ul>
                </div>
            </div>
        </div>
    );
}
