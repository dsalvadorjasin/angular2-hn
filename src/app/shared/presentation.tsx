import DOMPurify from 'dompurify';
import { NavLink } from 'react-router-dom';
import type { Story } from './api';
import { formatCommentCount } from './formatCommentCount';
import { useSettings } from './settings';

export function sanitizedHtml(content?: string) {
    const html = (content ?? '').replace(/[\u0080-\u009f]/g, (character) => `&#${character.charCodeAt(0)};`);
    return { __html: DOMPurify.sanitize(html, { USE_PROFILES: { html: true } }) };
}

export function StoryLink({ story, fontSize }: { story: Story; fontSize?: string }) {
    const { openLinkInNewTab } = useSettings();
    const style = fontSize ? { fontSize: `${fontSize}px` } : undefined;
    return /^https?:\/\//i.test(story.url)
        ? <a className="title" href={story.url} style={style}
            target={openLinkInNewTab ? '_blank' : undefined} rel={openLinkInNewTab ? 'noopener' : undefined}>{story.title}{' '}</a>
        : <NavLink className="title" to={`/item/${story.id}`} style={style}>{story.title}</NavLink>;
}

export function StoryDomain({ story }: { story: Story }) {
    return /^https?:\/\//i.test(story.url) && story.domain ? <span className="domain">({story.domain})</span> : null;
}

export function CommentLink({ story, mobile }: { story: Story; mobile?: boolean }) {
    return <NavLink to={`/item/${story.id}`} className={mobile ? 'comment-number' : undefined}>
        {mobile && ' • '}{formatCommentCount(story.comments_count)}
    </NavLink>;
}

export function UserLink({ name }: { name: string | null }) {
    return <NavLink to={`/user/${encodeURIComponent(name ?? '')}`}>{name}</NavLink>;
}

export function Loader() {
    return <app-loader><div className="loading-section"><div className="loader">Loading...</div></div></app-loader>;
}

export function ErrorMessage({ message }: { message: string }) {
    return <app-error-message><div className="error-section">
        <div className="skull">
            <div className="head"><div className="crack" /></div>
            <div className="mouth"><div className="teeth" /></div>
        </div>
        <p className="strong">{message}</p>
        <p>If you are offline viewing, you'll need to visit this page with a network connection first before it can work offline.</p>
    </div></app-error-message>;
}
