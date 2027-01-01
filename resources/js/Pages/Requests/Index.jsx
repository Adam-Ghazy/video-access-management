import React, { useEffect, useRef, useState } from 'react';
import { Head, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';

const zone = 'Asia/Jakarta';
const parts = value => Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(value)).map(part => [part.type, part.value]));
const inputTime = value => { const p = parts(value); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; };
const displayTime = value => new Intl.DateTimeFormat('en-GB', { timeZone: zone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(value));

function Review({ item, now }) {
    const [editing, setEditing] = useState(false);
    const [preview, setPreview] = useState(false);
    const [confirmEnd, setConfirmEnd] = useState(false);
    const dialog = useRef(null);
    const editButton = useRef(null);
    const access = item.access;
    const endForm = useForm({});
    const form = useForm({ starts_at: access ? inputTime(access.starts_at) : '', expires_at: access ? inputTime(access.expires_at) : '' });
    const state = item.status === 'approved' && access ? (now >= new Date(access.expires_at).getTime() ? 'Expired' : now < new Date(access.starts_at).getTime() ? 'Scheduled' : 'Active') : item.status === 'pending' ? 'Pending' : item.status;
    useEffect(() => {
        if (!editing) return;
        const element = dialog.current;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        element.showModal();
        return () => {
            if (element.open) element.close();
            document.body.style.overflow = previousOverflow;
            editButton.current?.focus();
        };
    }, [editing]);
    function closeEdit() { form.clearErrors(); setEditing(false); }
    function submit(event) {
        event.preventDefault();
        const options = { preserveScroll: true, onSuccess: () => setEditing(false) };
        if (item.status === 'pending') form.post(`/admin/requests/${item.id}/approve`, options);
        else form.put(`/admin/requests/${item.id}/access`, options);
    }
    function openEdit() {
        form.setData({ starts_at: inputTime(access.starts_at), expires_at: inputTime(access.expires_at) });
        form.clearErrors();
        setEditing(true);
    }
    const fields = <>
        <div className="request-fields">{[['starts_at', 'Start'], ['expires_at', 'End']].map(([name, label]) => <div key={name}><label htmlFor={`${name}-${item.id}`}>{label}</label><input id={`${name}-${item.id}`} type="datetime-local" value={form.data[name]} onChange={e => form.setData(name, e.target.value)} aria-invalid={!!form.errors[name]} aria-describedby={form.errors[name] ? `${name}-error-${item.id}` : undefined} />{form.errors[name] && <p id={`${name}-error-${item.id}`} role="alert" className="request-error">{form.errors[name]}</p>}</div>)}</div>
        {form.errors.request && <p role="alert" className="request-error">{form.errors.request}</p>}
    </>;
    return <li className="request-row">
        <div className="request-identity"><span className="request-video-icon" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6"><path d="M8 5.5v13l10-6.5z" strokeLinejoin="round" /></svg></span><div><h3>{item.video.title}</h3><p>{item.user.name}</p><p className="request-email">{item.user.email}</p></div></div>
        <div className="request-status"><span className="request-mobile-label">Status</span><span className={`request-state request-state-${state.toLowerCase()}`}><span aria-hidden="true" />{state}</span></div>
        <div className="request-date"><span className="request-mobile-label">Start</span>{access ? <time dateTime={access.starts_at}>{displayTime(access.starts_at)}</time> : '—'}</div>
        <div className="request-date"><span className="request-mobile-label">End</span>{access ? <time dateTime={access.expires_at}>{displayTime(access.expires_at)}</time> : '—'}</div>
        <div className="request-row-actions">
            <button type="button" className="request-preview-toggle" aria-expanded={preview} onClick={() => setPreview(!preview)}>{preview ? 'Close preview' : 'Preview video'}</button>
            {item.status === 'approved' && access && <button ref={editButton} type="button" className="request-edit" onClick={openEdit}>Edit access period</button>}
            {(state === 'Active' || state === 'Scheduled') && (!confirmEnd ? <button type="button" className="request-preview-toggle" onClick={() => { endForm.clearErrors(); setConfirmEnd(true); }}>End access</button> : <form className="request-end" onSubmit={event => { event.preventDefault(); endForm.post(`/admin/requests/${item.id}/end`, { preserveScroll: true, onSuccess: () => { setConfirmEnd(false); setEditing(false); } }); }}><p>End this customer's access to this video?</p><div className="request-actions"><button type="submit" disabled={endForm.processing}>Confirm end access</button><button type="button" className="request-cancel" disabled={endForm.processing} onClick={() => { endForm.clearErrors(); setConfirmEnd(false); }}>Cancel</button></div></form>)}
            {endForm.errors.end && <p role="alert" className="request-error">{endForm.errors.end}</p>}
        </div>
        {preview && <div className="request-preview"><video controls preload="none" src={`/admin/videos/${item.video.id}/preview`} aria-label={`Preview ${item.video.title}`} /></div>}
        {item.status === 'ended' && <p className="request-ended">Access ended at <time dateTime={item.updated_at}>{displayTime(item.updated_at)}</time> Asia/Jakarta (UTC+7)</p>}
        {item.status === 'pending' && <form onSubmit={submit} className="request-form" noValidate><div><h4>Set access period</h4><p>All times in Asia/Jakarta (UTC+7). End must be later than start. Check AM or PM if shown.</p></div>{fields}<div className="request-actions"><button type="submit" disabled={form.processing}>Approve request</button></div></form>}
        {editing && <dialog ref={dialog} className="request-dialog" aria-labelledby={`edit-title-${item.id}`} aria-describedby={`edit-description-${item.id}`} onCancel={event => { event.preventDefault(); closeEdit(); }}><form onSubmit={submit} className="request-form" noValidate><div><h4 id={`edit-title-${item.id}`}>Edit access period</h4><p id={`edit-description-${item.id}`}>All times in Asia/Jakarta (UTC+7). End must be later than start. Check AM or PM if shown.</p></div>{fields}<div className="request-actions"><button type="submit" disabled={form.processing}>Save changes</button><button type="button" className="request-cancel" onClick={closeEdit}>Cancel</button></div></form></dialog>}
    </li>;
}
export default function Index({ requests }) {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => { const timer = setInterval(() => setNow(Date.now()), 10000); return () => clearInterval(timer); }, []);
    return <AppLayout role="admin" title="Requests">
        <Head title="Requests" />
        <section className="panel request-panel"><div className="request-panel-heading"><div><h2>Access requests</h2><p>Times shown in Asia/Jakarta (UTC+7)</p></div></div>{requests.length === 0 ? <p className="request-empty">No requests yet</p> : <><div className="request-columns" aria-hidden="true"><span>Video / Customer</span><span>Status</span><span>Start</span><span>End</span><span>Actions</span></div><ul>{requests.map(item => <Review key={item.id} item={item} now={now} />)}</ul></>}</section>
    </AppLayout>;
}