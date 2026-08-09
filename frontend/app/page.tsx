'use client';

import { useAuth } from '@/lib/auth-context';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import Link from 'next/link';

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (isAuthenticated) {
      router.push('/dashboard');
    }
  }, [isAuthenticated, router]);

  if (isLoading) return <div className="flex justify-center items-center h-screen">Loading...</div>;

  return (
    <div className="flex flex-col items-center justify-center min-h-screen text-center px-4">
      <h1 className="text-5xl font-bold mb-4 bg-clip-text text-transparent" style={{ background: 'var(--accent-gradient)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
        AI Workflow Builder
      </h1>
      <p className="text-xl text-secondary mb-8 max-w-2xl">
        Build, manage, and scale complex AI agent workflows with granular access control and real-time execution monitoring.
      </p>
      
      <div className="flex gap-4">
        <Link href="/login" className="btn btn-primary">
          Log In
        </Link>
        <Link href="/signup" className="btn btn-secondary">
          Sign Up
        </Link>
      </div>
      
      <div className="mt-16 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl">
        <div className="glass-card">
          <div className="text-3xl mb-2">⚡</div>
          <h3 className="text-lg">Real-time Execution</h3>
          <p className="text-sm text-secondary">Watch your workflows execute step-by-step with live progress updates.</p>
        </div>
        <div className="glass-card">
          <div className="text-3xl mb-2">🛡️</div>
          <h3 className="text-lg">Granular Security</h3>
          <p className="text-sm text-secondary">Multi-tenant architecture with organization scoping and role-based access.</p>
        </div>
        <div className="glass-card">
          <div className="text-3xl mb-2">✋</div>
          <h3 className="text-lg">Approval Gates</h3>
          <p className="text-sm text-secondary">Pause workflows and require human intervention for critical steps.</p>
        </div>
      </div>
    </div>
  );
}
