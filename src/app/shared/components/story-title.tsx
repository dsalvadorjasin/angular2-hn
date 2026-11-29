import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { externalUrl } from '../format';
import type { Story } from '../models/story';
import { useSettings } from '../settings';

type Props = { item: Story; showDomain?: boolean; style?: CSSProperties };

export function StoryTitle({ item, showDomain, style }: Props) {
    const { openLinkInNewTab } = useSettings();
    const url = externalUrl(item.url);

    if (!url) return <Link className="title" style={style} to={`/item/${item.id}`}>{item.title}</Link>;

    return (
        <>
            <a className="title" style={style} href={url} target={openLinkInNewTab ? '_blank' : undefined}
                rel={openLinkInNewTab ? 'noopener' : undefined}>{item.title}</a>
            {showDomain && item.domain && <> <span className="domain">({item.domain})</span></>}
        </>
    );
}
