import React, { useRef, useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';

const field = 'mt-2 block w-full rounded border border-slate-400 bg-white px-3 py-2 text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-slate-800';
const button = 'cursor-pointer rounded border border-slate-700 px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800 disabled:cursor-wait disabled:opacity-50';

export default function Index({ videos }) {
    const [editing, setEditing] = useState(null);
    const [notice, setNotice] = useState('');
    const [deleting, setDeleting] = useState(false);
    const fileInput = useRef(null);
    const form = useForm({ title: '', file: null, _method: 'put' });

    function clear() {
        setEditing(null);
        form.reset();
        form.clearErrors();
        if (fileInput.current) fileInput.current.value = '';
    }

    function edit(video) {
        setEditing(video.id);
        setNotice('');
        form.setData({ title: video.title, file: null, _method: 'put' });
        form.clearErrors();
        if (fileInput.current) fileInput.current.value = '';
        document.getElementById('video-title')?.focus();
    }

    function submit(event) {
        event.preventDefault();
        setNotice('');
        const options = {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => { clear(); setNotice(editing ? 'Video updated' : 'Video added'); },
            onError: errors => { if (!Object.keys(errors).length) setNotice('Could not save the video'); },
        };
        if (editing) form.post(`/admin/videos/${editing}`, options);
        else form.transform(data => ({ title: data.title, file: data.file })).post('/admin/videos', { ...options, onFinish: () => form.transform(data => data) });
    }

    function remove(video) {
        if (!window.confirm(`Delete ${video.title}?`)) return;
        setDeleting(true);
        setNotice('');
        router.delete(`/admin/videos/${video.id}`, {
            preserveScroll: true,
            onSuccess: () => { if (editing === video.id) clear(); setNotice('Video deleted'); },
            onError: () => setNotice('Could not delete the video'),
            onFinish: () => setDeleting(false),
        });
    }

    return <main className="mx-auto max-w-5xl px-5 py-10 text-slate-950 sm:px-8 sm:py-14">
        <Head title="Videos" />
        <header className="mb-8 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div><p className="mb-2 text-sm font-medium text-slate-600">Video access</p><h1 className="text-3xl font-semibold tracking-tight">Videos</h1></div>
            <button className={button} onClick={() => router.post('/logout')}>Log out</button>
        </header>
        <nav aria-label="Admin" className="flex gap-6 text-sm font-medium"><Link className="underline" href="/admin/customers">Customers</Link><span aria-current="page">Videos</span><Link className="underline" href="/admin/requests">Requests</Link></nav>
        <p className="mt-5 min-h-6 text-sm text-slate-700" role="status" aria-live="polite">{notice}</p>
        <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section aria-labelledby="list-title">
                <h2 id="list-title" className="mb-5 text-xl font-semibold">Video list</h2>
                {videos.length === 0 ? <p className="text-slate-600">No videos yet</p> : <ul className="divide-y divide-slate-200 border-y border-slate-200">
                    {videos.map(video => <li key={video.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                        <p className="min-w-0 break-words font-medium">{video.title}</p>
                        <div className="flex gap-2"><button type="button" className={button} onClick={() => edit(video)} aria-label={`Edit ${video.title}`}>Edit</button><button type="button" className={button} disabled={deleting} onClick={() => remove(video)} aria-label={`Delete ${video.title}`}>Delete</button></div>
                    </li>)}
                </ul>}
            </section>
            <section aria-labelledby="form-title" className="border-t border-slate-200 pt-7 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <h2 id="form-title" className="mb-5 text-xl font-semibold">{editing ? 'Edit video' : 'Add video'}</h2>
                <form onSubmit={submit} className="grid gap-5" noValidate>
                    <div><label htmlFor="video-title" className="text-sm font-medium">Title</label><input id="video-title" className={field} value={form.data.title} onChange={e => form.setData('title', e.target.value)} required aria-invalid={!!form.errors.title} aria-describedby={form.errors.title ? 'title-error' : undefined} />{form.errors.title && <p id="title-error" role="alert" className="mt-2 text-sm text-red-700">{form.errors.title}</p>}</div>
                    <div><label htmlFor="video-file" className="text-sm font-medium">Video file</label><input ref={fileInput} id="video-file" className={field} type="file" accept="video/mp4,video/quicktime,video/webm" onChange={e => form.setData('file', e.target.files[0] || null)} required={!editing} aria-invalid={!!form.errors.file} aria-describedby={form.errors.file ? 'file-error' : 'file-help'} /><p id="file-help" className="mt-2 text-sm text-slate-600">MP4, MOV or WebM up to 100 MB{editing ? '. Leave blank to keep the current file' : ''}</p>{form.errors.file && <p id="file-error" role="alert" className="mt-2 text-sm text-red-700">{form.errors.file}</p>}</div>
                    {form.progress && <p className="text-sm text-slate-600">Uploading {form.progress.percentage}%</p>}
                    <div className="flex flex-wrap gap-3"><button className={`${button} bg-slate-900 text-white hover:bg-slate-700`} disabled={form.processing}>{editing ? 'Save changes' : 'Add video'}</button>{editing && <button type="button" className={button} onClick={clear}>Cancel</button>}</div>
                </form>
            </section>
        </div>
    </main>;
}
