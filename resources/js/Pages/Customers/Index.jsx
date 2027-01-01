import React, { useEffect, useRef, useState } from 'react';
import { Head, router, useForm } from '@inertiajs/react';
import AppLayout from '../../Layouts/AppLayout';

const field = 'mt-2 block w-full rounded border border-neutral-400 bg-white px-3 py-2 text-neutral-950 focus:outline-2 focus:outline-offset-2 focus:outline-neutral-800';
const button = 'cursor-pointer rounded border border-neutral-700 px-4 py-2 text-sm font-medium hover:bg-neutral-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-800 disabled:cursor-wait disabled:opacity-50';

export default function Index({ customers }) {
    const [editing, setEditing] = useState(null);
    const [notice, setNotice] = useState('');
    const [deleting, setDeleting] = useState(false);
    const form = useForm({ name: '', email: '', password: '' });
    const dialog = useRef(null);
    const trigger = useRef(null);
    const [open, setOpen] = useState(false);

    useEffect(() => {
        if (!open) return;
        const element = dialog.current;
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        element.showModal();
        element.querySelector('#customer-name')?.focus();
        return () => {
            if (element.open) element.close();
            document.body.style.overflow = overflow;
            if (trigger.current?.isConnected) trigger.current.focus();
        };
    }, [open]);

    function clear() {
        setOpen(false);
        setEditing(null);
        form.reset();
        form.clearErrors();
    }

    function add(event) {
        clear();
        trigger.current = event.currentTarget;
        setNotice('');
        setOpen(true);
    }

    function edit(customer, event) {
        trigger.current = event.currentTarget;
        setEditing(customer.id);
        setNotice('');
        form.setData({ name: customer.name, email: customer.email, password: '' });
        form.clearErrors();
        setOpen(true);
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

    return <AppLayout role="admin" title="Customers">
        <Head title="Customers" />
        <p className={notice ? 'mb-5 text-sm text-neutral-700' : 'sr-only'} role="status" aria-live="polite">{notice}</p>
        <section aria-labelledby="list-title" className="panel request-panel">
            <div className="request-panel-heading admin-list-heading"><div><h2 id="list-title">Customer list</h2><p>Manage customer accounts</p></div><div className="admin-heading-actions"><button type="button" className="admin-add" onClick={add}>Add customer</button></div></div>
            {customers.length === 0 ? <p className="request-empty">No customers yet</p> : <><div className="admin-list-columns admin-customer-columns" aria-hidden="true"><span>Customer</span><span>Email</span><span>Actions</span></div><ul>
                {customers.map(customer => <li key={customer.id} className="admin-list-row admin-customer-columns">
                    <div className="request-identity"><h3>{customer.name}</h3></div>
                    <div className="admin-email"><span className="admin-mobile-label">Email</span>{customer.email}</div>
                    <div className="request-row-actions"><button type="button" className="request-edit" onClick={event => edit(customer, event)} aria-label={`Edit ${customer.name}`}>Edit</button><button type="button" className="request-edit" disabled={deleting} onClick={() => remove(customer)} aria-label={`Delete ${customer.name}`}>Delete</button></div>
                </li>)}
            </ul></>}
        </section>
        {open && <dialog ref={dialog} className="request-dialog" aria-labelledby="form-title" onCancel={event => { event.preventDefault(); clear(); }}>
                <form onSubmit={submit} className="request-form grid gap-5" noValidate>
                    <h2 id="form-title" className="text-xl font-semibold">{editing ? 'Edit customer' : 'Add customer'}</h2>
                    {notice && <p role="alert">{notice}</p>}
                    <div><label htmlFor="customer-name" className="text-sm font-medium">Name</label><input id="customer-name" autoFocus className={field} value={form.data.name} onChange={e => form.setData('name', e.target.value)} autoComplete="name" required aria-invalid={!!form.errors.name} aria-describedby={form.errors.name ? 'name-error' : undefined} />{form.errors.name && <p id="name-error" role="alert" className="mt-2 text-sm text-neutral-900">{form.errors.name}</p>}</div>
                    <div><label htmlFor="customer-email" className="text-sm font-medium">Email</label><input id="customer-email" className={field} type="email" value={form.data.email} onChange={e => form.setData('email', e.target.value)} autoComplete="email" required aria-invalid={!!form.errors.email} aria-describedby={form.errors.email ? 'email-error' : undefined} />{form.errors.email && <p id="email-error" role="alert" className="mt-2 text-sm text-neutral-900">{form.errors.email}</p>}</div>
                    <div><label htmlFor="customer-password" className="text-sm font-medium">Password</label><input id="customer-password" className={field} type="password" value={form.data.password} onChange={e => form.setData('password', e.target.value)} autoComplete="new-password" required={!editing} aria-invalid={!!form.errors.password} aria-describedby={form.errors.password ? 'password-error' : 'password-help'} /><p id="password-help" className="mt-2 text-sm text-neutral-600">{editing ? 'Leave blank to keep the current password' : 'Use at least 8 characters'}</p>{form.errors.password && <p id="password-error" role="alert" className="mt-2 text-sm text-neutral-900">{form.errors.password}</p>}</div>
                    <div className="flex flex-wrap gap-3"><button className={`${button} bg-neutral-900 text-white hover:bg-neutral-700`} disabled={form.processing}>{editing ? 'Save changes' : 'Add customer'}</button><button type="button" className={button} onClick={clear}>Cancel</button></div>
                </form>
        </dialog>}
    </AppLayout>;
}