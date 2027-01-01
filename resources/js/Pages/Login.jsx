import React from 'react';
import { Head, useForm } from '@inertiajs/react';

export default function Login() {
    const { data, setData, post, processing, errors, reset } = useForm({ email: '', password: '' });
    function submit(event) {
        event.preventDefault();
        post('/login', { onFinish: () => reset('password') });
    }
    return <main className="login-page"><div className="login-card">
        <Head title="Log in" />
        <div className="flex items-center gap-3"><span className="brand-mark" aria-hidden="true">V</span><strong>Video access</strong></div>
        <h1>Log in</h1>
        <form onSubmit={submit} className="grid gap-4">
            <label>Email<input className="block w-full border p-2" type="email" autoComplete="email" value={data.email} onChange={e => setData('email', e.target.value)} required /></label>
            {errors.email && <p role="alert">{errors.email}</p>}
            <label>Password<input className="block w-full border p-2" type="password" autoComplete="current-password" value={data.password} onChange={e => setData('password', e.target.value)} required /></label>
            {errors.password && <p role="alert">{errors.password}</p>}
            <button className="bg-black p-2 text-white" disabled={processing}>Log in</button>
        </form>
    </div></main>;
}
