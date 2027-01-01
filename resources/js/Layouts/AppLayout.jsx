import React, { useRef, useState } from 'react';
import { Link, router } from '@inertiajs/react';

const paths = {
    customers: <><path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" /><circle cx="10" cy="7" r="4" /><path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></>,
    videos: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m10 9 5 3-5 3z" /></>,
    requests: <><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M9 8h6M9 12h6M9 16h4" /></>,
    logout: <><path d="M10 17v2a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3a2 2 0 0 1 2 2v2M14 16l4-4-4-4M8 12h10" /></>,
    menu: <path d="M4 6h16M4 12h16M4 18h16" />,
};
function Icon({ name, className = 'sidebar-icon' }) {
    return <svg className={className} aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}
function MenuIcon() { return <Icon name="menu" className="menu-icon" />; }

const adminLinks = [
    { label: 'Customers', href: '/admin/customers', icon: 'customers' },
    { label: 'Videos', href: '/admin/videos', icon: 'videos' },
    { label: 'Requests', href: '/admin/requests', icon: 'requests' },
];
const customerLinks = [{ label: 'Videos', href: '/dashboard', icon: 'videos' }];

export default function AppLayout({ role, title, children }) {
    const [open, setOpen] = useState(false);
    const menuButton = useRef(null);
    const links = role === 'admin' ? adminLinks : customerLinks;
    function handleKeyDown(event) {
        if (event.key === 'Escape' && open) {
            setOpen(false);
            menuButton.current?.focus();
        }
    }
    return <div className="app-shell" onKeyDown={handleKeyDown}>
        <a className="skip-link" href="#main-content">Skip to content</a>
        <aside id="navigation" className={`sidebar ${open ? 'sidebar-open' : ''}`}>
            <div className="sidebar-brand"><span className="brand-mark" aria-hidden="true">V</span><div><strong>Video access</strong><span>{role === 'admin' ? 'Admin' : 'Customer'}</span></div></div>
            <nav aria-label="Main navigation" className="sidebar-nav">
                <p>Overview</p>
                {links.map(link => <Link key={link.href} href={link.href} className={`sidebar-link ${link.label === title ? 'active' : ''}`} aria-current={link.label === title ? 'page' : undefined} onClick={() => setOpen(false)}><Icon name={link.icon} />{link.label}</Link>)}
            </nav>
            <div className="sidebar-footer"><button type="button" className="logout" onClick={() => router.post('/logout')}><Icon name="logout" />Log out</button></div>
        </aside>
        <div className="workspace">
            <header className="workspace-header">
                <button ref={menuButton} type="button" className="menu-button" aria-controls="navigation" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(!open)}><MenuIcon /></button>
                <span className="header-label">Video access</span><span aria-hidden="true" className="header-separator">/</span><span className="header-title">{title}</span>
            </header>
            <main id="main-content" className="workspace-main">{children}</main>
        </div>
    </div>;
}
