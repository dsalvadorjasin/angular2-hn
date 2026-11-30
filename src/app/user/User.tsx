import { useCallback } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { getUser } from '../shared/api';
import { ErrorMessage, Loader, sanitizedHtml } from '../shared/presentation';
import { useRequest } from '../shared/useRequest';

export default function User() {
    const { id = '' } = useParams();
    const navigate = useNavigate();
    const request = useCallback((signal: AbortSignal) => getUser(id, signal), [id]);
    const result = useRequest(request);
    const user = result?.data;
    return <app-user>
        {!result && <Loader />}
        {result?.failed && <ErrorMessage message={`Could not load user ${id}.`} />}
        {user && <div className="profile">
            <div className="mobile item-header"><p className="title-block">
                <span className="back-button" onClick={() => navigate(-1)} />Profile: {user.id}
            </p></div>
            <div className="main-details">
                <span className="name">{user.id}</span>
                <span className="right">{user.karma} ★</span>
                <p className="age">Created {user.created}</p>
            </div>
            {user.about && <div className="other-details"><p dangerouslySetInnerHTML={sanitizedHtml(user.about)} /></div>}
        </div>}
    </app-user>;
}
