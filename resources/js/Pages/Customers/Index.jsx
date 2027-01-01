import React, { useState } from 'react';
import { Head, Link, router, useForm } from '@inertiajs/react';

const field = 'mt-2 block w-full rounded border border-slate-400 bg-white px-3 py-2 text-slate-950 focus:outline-2 focus:outline-offset-2 focus:outline-slate-800';
const button = 'cursor-pointer rounded border border-slate-700 px-4 py-2 text-sm font-medium hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-800 disabled:cursor-wait disabled:opacity-50';

export default function Index({ customers }) {
    const [editing, setEditing] = useState(null);
    const [notice, setNotice] = useState('');
    const [deleting, setDeleting] = useState(false);
    const form = useForm({ name: '', email: '', password: '' });

    function clear() {
        setEditing(null);
        form.reset();
        form.clearErrors();
    }

    function edit(customer) {
        setEditing(customer.id);
        setNotice('');
        form.setData({ name: customer.name, email: customer.email, password: '' });
        form.clearErrors();
        document.getElementById('customer-name')?.focus();
    }

    function submit(event) {
        event.preventDefault();
        setNotice('');
        const options = {
            preserveScroll: true,
            onSuccess: () => { clear(); setNotice(editing ? 'Customer updated' : 'Customer added'); },
            onError: errors => { if (!Object.keys(errors).length) setNotice('Could not save the customer'); },
        };
        if (editing) form.put(`/admin/customers/${editing}`, options);
        else form.post('/admin/customers', options);
    }

    function remove(customer) {
        if (!window.confirm(`Delete ${customer.name}?`)) return;
        setDeleting(true);
        setNotice('');
        router.delete(`/admin/customers/${customer.id}`, {
            preserveScroll: true,
            onSuccess: () => { if (editing === customer.id) clear(); setNotice('Customer deleted'); },
            onError: () => setNotice('Could not delete the customer'),
            onFinish: () => setDeleting(false),
        });
    }

    return <main className="mx-auto max-w-5xl px-5 py-10 text-slate-950 sm:px-8 sm:py-14">
        <Head title="Customers" />
        <header className="mb-10 flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-6">
            <div><p className="mb-2 text-sm font-medium text-slate-600">Video access</p><h1 className="text-3xl font-semibold tracking-tight">Customers</h1></div>
            <button className={button} onClick={() => router.post('/logout')}>Log out</button>
        </header>
        <nav aria-label="Admin" className="flex gap-6 text-sm font-medium"><span aria-current="page">Customers</span><Link className="underline" href="/admin/videos">Videos</Link><Link className="underline" href="/admin/requests">Requests</Link></nav>
        <p className="mt-5 min-h-6 text-sm text-slate-700" role="status" aria-live="polite">{notice}</p>
        <div className="mt-6 grid gap-12 lg:grid-cols-[minmax(0,1fr)_20rem]">
            <section aria-labelledby="list-title">
                <h2 id="list-title" className="mb-5 text-xl font-semibold">Customer list</h2>
                {customers.length === 0 ? <p className="text-slate-600">No customers yet</p> : <ul className="divide-y divide-slate-200 border-y border-slate-200">
                    {customers.map(customer => <li key={customer.id} className="flex flex-wrap items-center justify-between gap-4 py-5">
                        <div className="min-w-0"><p className="font-medium">{customer.name}</p><p className="mt-1 break-all text-sm text-slate-600">{customer.email}</p></div>
                        <div className="flex gap-2"><button type="button" className={button} onClick={() => edit(customer)} aria-label={`Edit ${customer.name}`}>Edit</button><button type="button" className={button} disabled={deleting} onClick={() => remove(customer)} aria-label={`Delete ${customer.name}`}>Delete</button></div>
                    </li>)}
                </ul>}
            </section>
            <section aria-labelledby="form-title" className="border-t border-slate-200 pt-7 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <h2 id="form-title" className="mb-5 text-xl font-semibold">{editing ? 'Edit customer' : 'Add customer'}</h2>
                <form onSubmit={submit} className="grid gap-5" noValidate>
                    <div><label htmlFor="customer-name" className="text-sm font-medium">Name</label><input id="customer-name" className={field} value={form.data.name} onChange={e => form.setData('name', e.target.value)} autoComplete="name" required aria-invalid={!!form.errors.name} aria-describedby={form.errors.name ? 'name-error' : undefined} />{form.errors.name && <p id="name-error" role="alert" className="mt-2 text-sm text-red-700">{form.errors.name}</p>}</div>
                    <div><label htmlFor="customer-email" className="text-sm font-medium">Email</label><input id="customer-email" className={field} type="email" value={form.data.email} onChange={e => form.setData('email', e.target.value)} autoComplete="email" required aria-invalid={!!form.errors.email} aria-describedby={form.errors.email ? 'email-error' : undefined} />{form.errors.email && <p id="email-error" role="alert" className="mt-2 text-sm text-red-700">{form.errors.email}</p>}</div>
                    <div><label htmlFor="customer-password" className="text-sm font-medium">Password</label><input id="customer-password" className={field} type="password" value={form.data.password} onChange={e => form.setData('password', e.target.value)} autoComplete="new-password" required={!editing} aria-invalid={!!form.errors.password} aria-describedby={form.errors.password ? 'password-error' : 'password-help'} /><p id="password-help" className="mt-2 text-sm text-slate-600">{editing ? 'Leave blank to keep the current password' : 'Use at least 8 characters'}</p>{form.errors.password && <p id="password-error" role="alert" className="mt-2 text-sm text-red-700">{form.errors.password}</p>}</div>
                    <div className="flex flex-wrap gap-3"><button className={`${button} bg-slate-900 text-white hover:bg-slate-700`} disabled={form.processing}>{editing ? 'Save changes' : 'Add customer'}</button>{editing && <button type="button" className={button} onClick={clear}>Cancel</button>}</div>
                </form>
            </section>
        </div>
    </main>;
}
