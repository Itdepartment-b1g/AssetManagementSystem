import React, { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import {
    LayoutDashboard,
    Settings,
    Settings2,
    LogOut,
    Menu,
    X,
    Search,
    Bell
} from 'lucide-react';
import { getCurrentUser, hasManagerAccess } from './LoginForm';
import { Badge } from '@/components/ui/badge';

interface LayoutProps {
    children: ReactNode;
    onLogout: () => void;
    currentPage: 'dashboard' | 'dropdowns' | 'settings';
    onNavigate: (page: 'dashboard' | 'dropdowns' | 'settings') => void;
}

const Layout = ({ children, onLogout, currentPage, onNavigate }: LayoutProps) => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
    const currentUser = getCurrentUser();
    const hasManagerPrivileges = hasManagerAccess();

    const sidebarItems = [
        {
            id: 'dashboard',
            label: 'Dashboard',
            icon: LayoutDashboard,
            access: true
        },
        {
            id: 'dropdowns',
            label: 'Manage Dropdowns',
            icon: Settings2,
            access: hasManagerPrivileges
        },
        {
            id: 'settings',
            label: 'Settings',
            icon: Settings,
            access: true
        },
    ];

    return (
        <div className="min-h-screen bg-zinc-50 flex font-sans text-zinc-900">
            {/* Sidebar Navigation (Desktop) */}
            <aside className="hidden lg:flex w-72 flex-col fixed inset-y-0 z-50 bg-white border-r border-zinc-200">
                {/* Logo Area */}
                <div className="h-16 flex items-center px-6 border-b border-zinc-100">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                        </div>
                        <span className="font-bold text-lg tracking-tight text-zinc-900">Asset Manager</span>
                    </div>
                </div>

                {/* Navigation Items */}
                <div className="flex-1 py-6 px-4 space-y-1">
                    {sidebarItems.map((item) => (
                        item.access && (
                            <button
                                key={item.id}
                                onClick={() => onNavigate(item.id as any)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200 ${currentPage === item.id
                                        ? 'bg-indigo-50 text-indigo-700 shadow-sm ring-1 ring-indigo-200'
                                        : 'text-zinc-600 hover:bg-zinc-100'
                                    }`}
                            >
                                <item.icon className={`w-5 h-5 ${currentPage === item.id ? 'text-indigo-600' : 'text-zinc-500'}`} />
                                {item.label}
                            </button>
                        )
                    ))}
                </div>

                {/* User Profile */}
                <div className="p-4 border-t border-zinc-100 bg-zinc-50/50">
                    <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-semibold border border-indigo-200">
                            {currentUser?.user?.fullName?.charAt(0) || 'U'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-zinc-900 truncate">{currentUser?.user?.fullName}</p>
                            <p className="text-xs text-zinc-500 truncate">{currentUser?.user?.email}</p>
                        </div>
                    </div>
                    <Button
                        onClick={onLogout}
                        variant="outline"
                        className="w-full justify-start text-red-600 hover:text-red-700 hover:bg-red-50 border-red-100 hover:border-red-200 opacity-80 hover:opacity-100 transition-all"
                    >
                        <LogOut className="w-4 h-4 mr-2" />
                        Sign Out
                    </Button>
                </div>
            </aside>

            {/* Main Content Area */}
            <div className="lg:pl-72 w-full flex flex-col min-h-screen">
                {/* Mobile Header */}
                <header className="lg:hidden h-16 bg-white border-b border-zinc-200 flex items-center justify-between px-4 sticky top-0 z-40">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                            </svg>
                        </div>
                        <span className="font-bold text-lg text-zinc-900">B1G Asset</span>
                    </div>
                    <Button variant="ghost" size="sm" onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}>
                        {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
                    </Button>
                </header>

                {/* Mobile Sidebar Overlay */}
                {isMobileMenuOpen && (
                    <div className="lg:hidden fixed inset-0 z-40 bg-zinc-900/50 backdrop-blur-sm" onClick={() => setIsMobileMenuOpen(false)}>
                        <div
                            className="w-64 h-full bg-white shadow-xl p-4 flex flex-col absolute left-0"
                            onClick={e => e.stopPropagation()}
                        >
                            <div className="flex-1 space-y-1 mt-14">
                                {sidebarItems.map((item) => (
                                    item.access && (
                                        <button
                                            key={item.id}
                                            onClick={() => {
                                                onNavigate(item.id as any);
                                                setIsMobileMenuOpen(false);
                                            }}
                                            className={`w-full flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-colors ${currentPage === item.id
                                                    ? 'bg-indigo-50 text-indigo-700'
                                                    : 'text-zinc-600 hover:bg-zinc-100'
                                                }`}
                                        >
                                            <item.icon className="w-5 h-5" />
                                            {item.label}
                                        </button>
                                    )
                                ))}
                            </div>
                            <div className="border-t border-zinc-100 pt-4">
                                <Button
                                    onClick={onLogout}
                                    variant="ghost"
                                    className="w-full justify-start text-red-600 hover:bg-red-50"
                                >
                                    <LogOut className="w-4 h-4 mr-2" />
                                    Sign Out
                                </Button>
                            </div>
                        </div>
                    </div>
                )}

                {/* Top Header (Desktop) - Search & Stats */}
                <header className="hidden lg:flex h-16 bg-white border-b border-zinc-200 items-center justify-between px-8 sticky top-0 z-40 bg-white/80 backdrop-blur-sm">
                    <div className="w-96">
                        <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-400" />
                            <input
                                type="text"
                                placeholder="Search assets, employees..."
                                className="w-full h-10 pl-10 pr-4 bg-zinc-50 border-none rounded-full text-sm focus:ring-2 focus:ring-indigo-500/20 focus:bg-white transition-all outline-none"
                            />
                        </div>
                    </div>

                    <div className="flex items-center gap-4">
                        <button className="relative p-2 text-zinc-400 hover:text-zinc-600 transition-colors">
                            <Bell className="w-5 h-5" />
                            <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full ring-2 ring-white"></span>
                        </button>
                        <div className="h-6 w-px bg-zinc-200"></div>
                        <Badge variant={hasManagerPrivileges ? 'default' : 'secondary'} className="bg-zinc-100 text-zinc-700 hover:bg-zinc-200">
                            {currentUser?.user?.role || 'User'}
                        </Badge>
                    </div>
                </header>

                {/* Scrollable Content */}
                <main className="flex-1 p-4 lg:p-8 overflow-y-auto">
                    <div className="max-w-7xl mx-auto w-full">
                        {children}
                    </div>
                </main>
            </div>
        </div>
    );
};

export default Layout;
