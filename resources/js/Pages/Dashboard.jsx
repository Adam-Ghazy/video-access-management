import React, { useState } from 'react';
import { Head, router } from '@inertiajs/react';

export default function Dashboard({ videos }) {
    const [error, setError] = useState('');
    const [busy, setBusy] = useState(false);
    function request(video) {
        setError('');
        setBusy(true);
        router.post(`/videos/${video.id}/requests`, {}, { preserveScroll: true, onError: errors => setError(errors.request || 'Could not send request'), onFinish: () => setBusy(false) });
    }
    return <main className="mx-auto max-w-5xl px-5 py-10 text-slate-950 sm:px-8 sm:py-14">
        <Head title="Videos" />
        <header className="mb-10 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div><p className="mb-2 text-sm text-slate-600">Video access</p><h1 className="text-3xl font-semibold">Videos</h1></div>
            <button className="rounded border border-slate-700 px-4 py-2" onClick={() => router.post('/logout')}>Log out</button>
        </header>
        <p className="mb-6 text-slate-600">Request access to a video</p>
        {error && <p role="alert" className="mb-5 text-red-700">{error}</p>}
        {videos.length === 0 ? <p>No videos yet</p> : <ul className="divide-y divide-slate-200 border-y border-slate-200">
            {videos.map(video => <li key={video.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                <div><h2 className="font-medium">{video.title}</h2><p className="mt-1 text-sm text-slate-600">{video.state}{video.expires_at && ` until ${new Date(video.expires_at).toLocaleString()} (${Intl.DateTimeFormat().resolvedOptions().timeZone})`}</p></div>
                {video.state === 'Active' && <video className="w-full rounded bg-black" controls preload="metadata" src={`/videos/${video.id}/play`}>Your browser does not support video playback</video>}
                {video.state === 'Available' && <button disabled={busy} onClick={() => request(video)} className="rounded bg-slate-900 px-4 py-2 text-sm font-medium text-white disabled:opacity-50">Request access</button>}
            </li>)}
        </ul>}
    </main>;
}
