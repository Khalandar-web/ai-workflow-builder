'use client';

import { useAuth } from '@/lib/auth-context';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const { signUp, isLoading } = useAuth();
  const router = useRouter();

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    try {
      await signUp(email, password, displayName);
      router.push('/dashboard');
    } catch (err: any) {
      setErrorMsg(err.message || 'Failed to sign up');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card glass-card animate-slide-up">
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold">Create Account</h2>
          <p className="text-secondary text-sm">Join to build AI workflows</p>
        </div>
        
        <form onSubmit={handleSignUp} className="flex flex-col gap-4">
          <div className="form-group mb-0">
            <label className="form-label">Name</label>
            <input 
              type="text" 
              className="form-input" 
              value={displayName} 
              onChange={e => setDisplayName(e.target.value)} 
              required 
            />
          </div>
          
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
            {isLoading ? 'Creating account...' : 'Sign Up'}
          </button>
        </form>
        
        <div className="mt-6 text-center text-sm text-secondary">
          Already have an account? <Link href="/login" className="text-indigo-400 hover:text-indigo-300 ml-1">Log in</Link>
        </div>
      </div>
    </div>
  );
}
