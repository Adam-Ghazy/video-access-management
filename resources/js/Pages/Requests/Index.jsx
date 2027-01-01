import React from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';

const button = 'rounded border border-slate-700 px-4 py-2 text-sm font-medium disabled:opacity-50';
function Review({ item }) {
    const form = useForm({ starts_at: '', expires_at: '' });
    function submit(event) {
        event.preventDefault();
        form.post(`/admin/requests/${item.id}/approve`, { preserveScroll: true });
    }
    return <li className="grid gap-5 py-6 md:grid-cols-2">
        <div><h2 className="font-medium">{item.video.title}</h2><p className="mt-1 text-sm text-slate-600">{item.user.name} · {item.user.email}</p><p className="mt-2 text-sm capitalize">{item.status}</p>{item.access && <p className="mt-2 text-sm text-slate-600">{item.access.starts_at} to {item.access.expires_at} UTC</p>}</div>
        {item.status === 'pending' && <form onSubmit={submit} className="grid gap-3" noValidate>
            <p className="text-sm text-slate-600">Enter times in UTC</p>
            {['starts_at', 'expires_at'].map((name, i) => <div key={name}><label htmlFor={`${name}-${item.id}`} className="text-sm font-medium">{i ? 'Expires' : 'Starts'}</label><input id={`${name}-${item.id}`} type="datetime-local" className="mt-1 block w-full rounded border border-slate-400 px-3 py-2" value={form.data[name]} onChange={e => form.setData(name, e.target.value)} aria-invalid={!!form.errors[name]} />{form.errors[name] && <p role="alert" className="mt-1 text-sm text-red-700">{form.errors[name]}</p>}</div>)}
            {form.errors.request && <p role="alert" className="text-sm text-red-700">{form.errors.request}</p>}
            <div><button disabled={form.processing} className={`${button} bg-slate-900 text-white`}>Approve</button></div>
        </form>}
    </li>;
}
export default function Index({ requests }) {
    return <main className="mx-auto max-w-5xl px-5 py-10 text-slate-950 sm:px-8 sm:py-14">
        <Head title="Requests" />
        <header className="mb-8 flex flex-wrap justify-between gap-4 border-b border-slate-200 pb-6"><div><p className="mb-2 text-sm text-slate-600">Video access</p><h1 className="text-3xl font-semibold">Requests</h1></div><button className={button} onClick={() => router.post('/logout')}>Log out</button></header>
        <nav aria-label="Admin" className="flex gap-6 text-sm font-medium"><Link className="underline" href="/admin/customers">Customers</Link><Link className="underline" href="/admin/videos">Videos</Link><span aria-current="page">Requests</span></nav>
        <section className="mt-10"><h2 className="mb-5 text-xl font-semibold">Access requests</h2>{requests.length === 0 ? <p className="text-slate-600">No requests yet</p> : <ul className="divide-y divide-slate-200 border-y border-slate-200">{requests.map(item => <Review key={item.id} item={item} />)}</ul>}</section>
    </main>;
}
