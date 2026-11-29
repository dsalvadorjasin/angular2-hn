import { useNavigate } from 'react-router-dom';

export function BackButton() {
    const navigate = useNavigate();
    return <button type="button" className="back-button" aria-label="Back" onClick={() => navigate(-1)} />;
}
