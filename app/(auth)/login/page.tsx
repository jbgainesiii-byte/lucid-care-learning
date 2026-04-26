import { Suspense } from 'react'
import { LoginForm } from './LoginForm'

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-8 py-24">
      <div className="w-full max-w-md">
        <div className="mb-12 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-px w-8 bg-border" />
          Lucid Care Learning
          <span className="h-px w-8 bg-border" />
        </div>

        <h1 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl">
          Sign in.
        </h1>
        <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
          Enter your Lucid email. We&apos;ll send you a one-time sign-in link — no password to remember.
        </p>

        <Suspense fallback={<div className="mt-12 h-32" aria-hidden />}>
          <LoginForm />
        </Suspense>
      </div>
    </main>
  )
}
