import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

export default async function TeamPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) redirect('/login')

  const { data: agent } = await supabase
    .from('agents')
    .select('full_name, role')
    .eq('auth_user_id', user.id)
    .maybeSingle()

  if (!agent || agent.role !== 'manager') redirect('/')

  return (
    <main className="flex flex-1 items-center justify-center px-8 py-24">
      <div className="w-full max-w-2xl">
        <div className="mb-12 flex items-center gap-3 text-xs uppercase tracking-[0.2em] text-muted-foreground">
          <span className="h-px w-8 bg-border" />
          Manager
          <span className="h-px w-8 bg-border" />
        </div>

        <h1 className="font-serif text-4xl leading-tight tracking-tight md:text-5xl">
          Welcome, <em className="text-[var(--accent)]">{firstName(agent.full_name)}</em>.
        </h1>

        <p className="mt-8 max-w-xl text-base leading-relaxed text-muted-foreground">
          You&apos;re signed in as a manager. The team dashboard, heat map,
          1:1 generator, and new-hire pipeline are spec Phase 6 — coming next.
        </p>

        <div className="mt-12 h-px w-16 bg-border" />

        <p className="mt-8 text-xs uppercase tracking-[0.18em] text-muted-foreground">
          Auth wiring confirmed &middot; manager surface in flight
        </p>
      </div>
    </main>
  )
}

function firstName(full: string): string {
  return full.split(' ')[0]
}
