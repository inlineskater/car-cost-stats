import { useState } from 'react'
import { supabase } from '@/lib/supabase'
import { isAllowedAuthEmail } from '@/lib/authAllowlist'
import Input from '@/components/ui/Input'
import Button from '@/components/ui/Button'

export default function Auth() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    setMessage(null)

    if (!isAllowedAuthEmail(email)) {
      setError('This email is not allowed to access this app.')
      setLoading(false)
      return
    }

    if (mode === 'signup') {
      const { error } = await supabase.auth.signUp({ email, password })
      if (error) setError(error.message)
      else setMessage('Check your email to confirm your account.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setError(error.message)
    }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-surface-sidebar flex items-center justify-center p-4 safe-top safe-bottom">
      <div className="w-full max-w-sm bg-white rounded-lg shadow-pop p-6 sm:p-8">
        <div className="mb-6">
          <div className="text-5xl leading-none mb-3 select-none">🚗</div>
          <h1 className="text-2xl font-bold text-ink tracking-tight">Car Cost Tracker</h1>
          <p className="text-ink-muted text-sm mt-1">Track every kilometre and every złoty.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
          />
          <Input
            label="Password"
            type="password"
            required
            minLength={mode === 'signup' ? 8 : undefined}
            autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          {error && (
            <p role="alert" className="text-sm rounded-md px-3 py-2 bg-[#ffe2dd] text-[#5d1715]">{error}</p>
          )}
          {message && (
            <p role="status" className="text-sm rounded-md px-3 py-2 bg-[#dbeddb] text-[#1c3829]">{message}</p>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={loading}>
            {loading ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
          </Button>
        </form>

        <p className="text-center text-ink-muted text-sm mt-6">
          {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
          <button
            type="button"
            onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError(null); setMessage(null) }}
            className="text-accent hover:text-accent-hover font-medium"
          >
            {mode === 'signin' ? 'Sign up' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  )
}
