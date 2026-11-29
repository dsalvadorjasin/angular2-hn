import DOMPurify from 'dompurify';

type Props = { html?: string; as?: 'div' | 'p'; className?: string };

export function HtmlContent({ html = '', as: Tag = 'div', className }: Props) {
    return <Tag className={className} dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(html) }} />;
}
