'use client'

import { useState, type FormEvent } from 'react'
import { useSearchParams } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { isAllowedEmail } from '@/lib/config'

type Status = 'idle' | 'submitting' | 'sent' | 'error'

const ERROR_MESSAGES: Record<string, string> = {
  not_provisioned: 'Your account is not yet provisioned. Contact your manager to be added.',
  exchange_failed: 'That sign-in link expired or was already used. Try again below.',
  missing_code: 'That sign-in link looks malformed. Try again below.',
  no_user: 'Sign-in completed but no user was found. Try again.',
}

export function LoginForm() {
  const params = useSearchParams()
  const incomingError = params.get('error')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState<string | null>(
    incomingError ? (ERROR_MESSAGES[incomingError] ?? 'Sign-in error. Try again.') : null,
  )

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)

    if (!isAllowedEmail(email)) {
      setError('Please use your Lucid email address.')
      return
    }

    setStatus('submitting')
    try {
      const supabase = createClient()
      const { error: authError } = await supabase.auth.signInWithOtp({
        email,
        options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
      })
      if (authError) throw authError
      setStatus('sent')
    } catch (err) {
      console.error(err)
      setStatus('error')
      setError('Could not send sign-in link. Try again or contact your manager.')
    }
  }

  if (status === 'sent') {
    return (
      <div className="mt-12 border-y border-border py-8">
        <p className="font-serif text-2xl tracking-tight">
          Check your inbox.
        </p>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
          We sent a sign-in link to <span className="text-foreground">{email}</span>. The link
          opens this site and signs you in. It expires in an hour.
        </p>
      </div>
    )
  }

  return (
    <form onSubmit={onSubmit} className="mt-12 space-y-6">
      <div>
        <label htmlFor="email" className="block text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Lucid email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          autoFocus
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@lucidmotors.com"
          className="mt-3 w-full border-b border-border bg-transparent py-2 text-base outline-none transition-colors focus:border-foreground placeholder:text-muted-foreground/60"
        />
      </div>

      {error && <p className="text-sm text-[var(--destructive)]">{error}</p>}

      <button
        type="submit"
        disabled={status === 'submitting'}
        className="border border-foreground bg-foreground px-6 py-3 text-xs uppercase tracking-[0.2em] text-background transition-colors hover:bg-transparent hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
      >
        {status === 'submitting' ? 'Sending…' : 'Send sign-in link'}
      </button>
    </form>
  )
}
