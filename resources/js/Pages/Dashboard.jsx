import React from 'react';
import { Head, router } from '@inertiajs/react';

export default function Dashboard() {
    return <main className="mx-auto max-w-3xl p-8">
        <Head title="Dashboard" />
        <h1 className="mb-6 text-2xl font-semibold">Dashboard</h1>
        <button className="bg-black p-2 text-white" onClick={() => router.post('/logout')}>Log out</button>
    </main>;
}
