// Magic-link callback handler.
// Supabase redirects here with ?code=... after the user clicks the email link.
// We exchange the code for a session, then verify the signed-in user has
// an agents row. If not, sign them out and bounce them back to /login.

import { NextResponse, type NextRequest } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')

  if (!code) {
    return NextResponse.redirect(`${origin}/login?error=missing_code`)
  }

  const supabase = await createClient()
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code)
  if (exchangeError) {
    console.error('exchangeCodeForSession failed', exchangeError)
    return NextResponse.redirect(`${origin}/login?error=exchange_failed`)
  }

  const { data: { user } } = await supabase.auth.getUser()
  if (!user || !user.email) {
    await supabase.auth.signOut()
    return NextResponse.redirect(`${origin}/login?error=no_user`)
  }

  const { data: agent } = await supabase
    .from('agents')
    .select('id, role, onboarding_status, deactivated_at')
    .eq('email', user.email)
    .maybeSingle()

  if (!agent || agent.deactivated_at) {
    await supabase.auth.signOut()
    return NextResponse.redirect(`${origin}/login?error=not_provisioned`)
  }

  // Route by role + onboarding state.
  if (agent.role === 'manager') {
    return NextResponse.redirect(`${origin}/team`)
  }
  if (agent.onboarding_status !== 'graduated') {
    return NextResponse.redirect(`${origin}/onboarding`)
  }
  return NextResponse.redirect(`${origin}/`)
}
