import { useCallback } from 'react';
import { useParams } from 'react-router-dom';
import { BackButton } from '../shared/components/back-button';
import { ErrorMessage } from '../shared/components/error-message/error-message';
import { HtmlContent } from '../shared/components/html-content';
import { Loader } from '../shared/components/loader/loader';
import { fetchUser } from '../shared/hackernews-api';
import type { User } from '../shared/models/user';
import { useResource } from '../shared/use-resource';

function Profile({ user }: { user: User }) {
    return (
        <div className="profile">
            <div className="mobile item-header">
                <p className="title-block"><BackButton />Profile: {user.id}</p>
            </div>
            <div className="main-details">
                <span className="name">{user.id}</span>
                <span className="right">{user.karma} ★</span>
                <p className="age">Created {user.created}</p>
            </div>
            {user.about && <div className="other-details"><HtmlContent as="p" html={user.about} /></div>}
        </div>
    );
}

export default function UserPage() {
    const { id = '' } = useParams();
    const load = useCallback((signal: AbortSignal) => fetchUser(id, signal), [id]);
    const result = useResource(load);

    return (
        <main className="user-page">
            {result.status === 'loading' && <Loader />}
            {result.status === 'error' && <ErrorMessage message={`Could not load user ${id}.`} />}
            {result.status === 'ready' && <Profile user={result.data} />}
        </main>
    );
}
