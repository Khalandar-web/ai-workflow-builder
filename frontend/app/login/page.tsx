'use client';

import { useAuth } from '@/lib/auth-context';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { signIn, isLoading } = useAuth();
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await signIn(email, password);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sign in');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-card animate-slide-up">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold">Welcome Back</h2>
          <p className="text-secondary text-sm">Sign in to your account</p>
        </div>
        
        <form onSubmit={handleLogin} className="flex flex-col gap-4">
          <div className="form-group mb-0">
            <label className="form-label">Email</label>
            <input 
              type="email" 
              className="form-input" 
              value={email} 
              onChange={e => setEmail(e.target.value)} 
              required 
            />
          </div>
          
          <div className="form-group mb-0">
            <label className="form-label">Password</label>
            <input 
              type="password" 
              className="form-input" 
              value={password} 
              onChange={e => setPassword(e.target.value)} 
              required 
            />
          </div>
          
          {errorMsg && (
            <div className="text-error text-sm p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
              {errorMsg}
            </div>
          )}
          
          <button type="submit" className="btn btn-primary mt-2" disabled={isLoading}>
            {isLoading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm text-secondary">
          Don't have an account? <Link href="/signup" className="text-indigo-400 hover:text-indigo-300 ml-1">Sign up</Link>
        </div>
      </div>
    </div>
  );
}
