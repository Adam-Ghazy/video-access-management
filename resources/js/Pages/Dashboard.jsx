import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';
import AppLayout from '../Layouts/AppLayout';

export default function Dashboard({ videos }) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    function request(video) {
        setError('');
        setBusy(true);
        router.post(`/videos/${video.id}/requests`, {}, { preserveScroll: true, onError: errors => setError(errors.request || 'Could not send request'), onFinish: () => setBusy(false) });
    }
    return <AppLayout role="customer" title="Videos">
        <Head title="Videos" />
        <div className="page-heading"><h1>Videos</h1><p className="mt-2 text-neutral-600">Browse the catalog and request access to watch</p></div>
        {error && <p role="alert" className="mb-5 text-neutral-900">{error}</p>}
        {videos.length === 0 ? <div className="panel text-neutral-600">No videos yet</div> : <ul className="catalog-grid">
            {videos.map(video => <li key={video.id} className="video-card">
                {video.state === 'Active' ? <video className="video-media" controls preload="metadata" src={`/videos/${video.id}/play`} aria-label={`Play ${video.title}`}>Your browser does not support video playback</video> : <div className="video-placeholder" aria-label="Video locked">
                    <div className="placeholder-shapes" aria-hidden="true"><span></span><span></span><span></span></div>
                    <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7"><rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/></svg>
                </div>}
                <div className="video-card-body">
                    <div className="video-card-heading"><h2>{video.title}</h2><span className="video-state">{video.state}</span></div>
                    {video.expires_at && <p className="video-detail">Access ends {new Date(video.expires_at).toLocaleString()} ({Intl.DateTimeFormat().resolvedOptions().timeZone})</p>}
                    {video.state === 'Available' && <button disabled={busy} onClick={() => request(video)} className="video-request">Request access</button>}
                    {video.state === 'Pending' && <p className="video-detail">Request pending</p>}
                    {video.state === 'Scheduled' && <p className="video-detail">Access is scheduled</p>}
                </div>
            </li>)}
        </ul>}
    </AppLayout>;
}
