'use client';

import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';
import { OrgSelector } from '@/components/OrgSelector';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isLoading, user, signOut } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isLoading, isAuthenticated, router]);

  if (isLoading || !isAuthenticated) return <div className="flex justify-center items-center h-screen">Loading...</div>;

  return (
    <div className="dashboard-layout">
      <aside className="sidebar">
        <div className="mb-8">
          <h2 className="text-xl font-bold bg-clip-text text-transparent" style={{ background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            WorkflowEngine
          </h2>
        </div>
        
        <div className="mb-8">
          <OrgSelector />
        </div>
        
        <nav className="flex flex-col gap-2">
          <Link href="/dashboard" className="btn btn-ghost justify-start px-3 py-2 text-left">
            <span className="mr-2">📊</span> Dashboard
          </Link>
          <Link href="/workflows" className="btn btn-ghost justify-start px-3 py-2 text-left">
            <span className="mr-2">⚡</span> Workflows
          </Link>
          <Link href="/org" className="btn btn-ghost justify-start px-3 py-2 text-left">
            <span className="mr-2">⚙️</span> Settings
          </Link>
        </nav>
        
        <div className="mt-auto">
          <div className="flex items-center gap-3 mb-4 px-3 py-2 glass-card border-none bg-black/20">
            <div className="w-8 h-8 rounded-full bg-indigo-500 flex items-center justify-center font-bold">
              {user?.displayName?.charAt(0) || user?.email?.charAt(0) || 'U'}
            </div>
            <div className="overflow-hidden">
              <div className="text-sm font-medium truncate">{user?.displayName}</div>
              <div className="text-xs text-secondary truncate">{user?.email}</div>
            </div>
          </div>
          <button onClick={() => signOut()} className="btn btn-ghost w-full justify-start text-secondary hover:text-error">
            <span className="mr-2">🚪</span> Log Out
          </button>
        </div>
      </aside>
      
      <main className="main-content bg-main">
        {children}
      </main>
    </div>
  );
}
