import React, { useEffect, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';

const field = 'mt-2 block w-full rounded border border-neutral-400 bg-white px-3 py-2 text-neutral-950 focus:outline-2 focus:outline-offset-2 focus:outline-neutral-800';
const button = 'cursor-pointer rounded border border-neutral-700 px-4 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-800 disabled:cursor-wait disabled:opacity-50';

export default function Index({ videos }) {
    const [editing, setEditing] = useState(null);
    const [notice, setNotice] = useState('');
    const [deleting, setDeleting] = useState(false);
    const fileInput = useRef(null);
    const dialog = useRef(null);
    const trigger = useRef(null);
    const [open, setOpen] = useState(false);
    const [preview, setPreview] = useState(null);
    const previewDialog = useRef(null);
    const previewTrigger = useRef(null);
    const form = useForm({ title: '', file: null, _method: 'put' });

    useEffect(() => {
        if (!open) return;
        const element = dialog.current;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        element.showModal();
        element.querySelector('#video-title')?.focus();
        return () => {
            if (element.open) element.close();
            document.body.style.overflow = overflow;
            if (trigger.current?.isConnected) trigger.current.focus();
        };
    }, [open]);

    useEffect(() => {
        if (!preview) return;
        const element = previewDialog.current;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        element.showModal();
        element.querySelector('button')?.focus();
        return () => {
            if (element.open) element.close();
            document.body.style.overflow = overflow;
            if (previewTrigger.current?.isConnected) previewTrigger.current.focus();
        };
    }, [preview]);

    function clear() {
        setOpen(false);
        setEditing(null);
        form.reset();
        form.clearErrors();
        if (fileInput.current) fileInput.current.value = '';
    }

    function add(event) {
        clear();
        trigger.current = event.currentTarget;
        setNotice('');
        setOpen(true);
    }

    function edit(video, event) {
        trigger.current = event.currentTarget;
        setEditing(video.id);
        setNotice('');
        form.setData({ title: video.title, file: null, _method: 'put' });
        form.clearErrors();
        if (fileInput.current) fileInput.current.value = '';
        setOpen(true);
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
        form.transform(editing ? data => data : data => ({ title: data.title, file: data.file }));
        form.post(editing ? `/admin/videos/${editing}` : '/admin/videos', {
            ...options,
            onFinish: () => form.transform(data => data),
        });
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

    return <AppLayout role="admin" title="Videos">
        <Head title="Videos" />
        <p className={notice ? 'mb-5 text-sm text-neutral-700' : 'sr-only'} role="status" aria-live="polite">{notice}</p>
        <section aria-labelledby="list-title" className="panel request-panel">
            <div className="request-panel-heading admin-list-heading"><div><h2 id="list-title">Video library</h2><p>Preview, edit or remove a video</p></div><div className="admin-heading-actions"><button type="button" className="admin-add" onClick={add}>Add video</button></div></div>
            {videos.length === 0 ? <p className="request-empty">No videos yet</p> : <><div className="admin-list-columns admin-video-columns" aria-hidden="true"><span>Video</span><span>Actions</span></div><ul>
                {videos.map(video => <li key={video.id} className="admin-list-row admin-video-columns">
                    <div className="request-identity"><span className="request-video-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M8 5.5v13l10-6.5z" strokeLinejoin="round" /></svg></span><h3>{video.title}</h3></div>
                    <div className="request-row-actions"><button type="button" className="request-preview-toggle" onClick={event => { previewTrigger.current = event.currentTarget; setPreview(video); }} aria-label={`Preview ${video.title}`}>Preview</button><button type="button" className="request-edit" onClick={event => edit(video, event)} aria-label={`Edit ${video.title}`}>Edit</button><button type="button" className="request-edit" disabled={deleting} onClick={() => remove(video)} aria-label={`Delete ${video.title}`}>Delete</button></div>
                </li>)}
            </ul></>}
        </section>
        {preview && <dialog ref={previewDialog} className="request-dialog" aria-labelledby="preview-title" onCancel={event => { event.preventDefault(); setPreview(null); }}>
            <div className="request-form grid gap-5">
                <h2 id="preview-title" className="text-xl font-semibold">{preview.title}</h2>
                <div className="request-preview"><video controls preload="none" src={`/admin/videos/${preview.id}/preview`} aria-label={`Preview ${preview.title}`} /></div>
                <div><button type="button" className={button} onClick={() => setPreview(null)}>Close</button></div>
            </div>
        </dialog>}
        {open && <dialog ref={dialog} className="request-dialog" aria-labelledby="form-title" onCancel={event => { event.preventDefault(); clear(); }}>
                <form onSubmit={submit} className="request-form grid gap-5" noValidate>
                    <h2 id="form-title" className="text-xl font-semibold">{editing ? 'Edit video' : 'Add video'}</h2>
                    {notice && <p role="alert">{notice}</p>}
                    <div><label htmlFor="video-title" className="text-sm font-medium">Title</label><input id="video-title" autoFocus className={field} value={form.data.title} onChange={e => form.setData('title', e.target.value)} required aria-invalid={!!form.errors.title} aria-describedby={form.errors.title ? 'title-error' : undefined} />{form.errors.title && <p id="title-error" role="alert" className="mt-2 text-sm text-neutral-900">{form.errors.title}</p>}</div>
                    <div><label htmlFor="video-file" className="text-sm font-medium">Video file</label><input ref={fileInput} id="video-file" className={field} type="file" accept="video/mp4,video/quicktime,video/webm" onChange={e => form.setData('file', e.target.files[0] || null)} required={!editing} aria-invalid={!!form.errors.file} aria-describedby={form.errors.file ? 'file-error' : 'file-help'} /><p id="file-help" className="mt-2 text-sm text-neutral-600">MP4, MOV or WebM up to 100 MB{editing ? '. Leave blank to keep the current file' : ''}</p>{form.errors.file && <p id="file-error" role="alert" className="mt-2 text-sm text-neutral-900">{form.errors.file}</p>}</div>
                    {form.progress && <p className="text-sm text-neutral-600">Uploading {form.progress.percentage}%</p>}
                    <div className="flex flex-wrap gap-3"><button className={`${button} bg-neutral-900 text-white hover:bg-neutral-700`} disabled={form.processing}>{editing ? 'Save changes' : 'Add video'}</button><button type="button" className={button} onClick={clear}>Cancel</button></div>
                </form>
        </dialog>}
    </AppLayout>;
}