// Provision a new agent or manager record. The agent's auth_user_id is left
// NULL — it gets populated automatically the first time they sign in via the
// magic link, by the on_auth_user_created trigger.
//
// Usage:
//   pnpm exec tsx scripts/seed-agent.ts \
//     --email jay.patel@lucidmotors.com \
//     --name "Jay Patel" \
//     --role agent \
//     --manager-email johnnybgainesiii@lucidmotors.com
//
//   pnpm exec tsx scripts/seed-agent.ts \
//     --email johnnybgainesiii@lucidmotors.com \
//     --name "Johnny B. Gaines III" \
//     --role manager \
//     --status graduated
//
// Required env: SUPABASE_DB_PASSWORD, NEXT_PUBLIC_SUPABASE_URL.

import { Client } from 'pg'

const password = process.env.SUPABASE_DB_PASSWORD
const url = process.env.NEXT_PUBLIC_SUPABASE_URL
if (!password || !url) {
  throw new Error('Set SUPABASE_DB_PASSWORD and NEXT_PUBLIC_SUPABASE_URL.')
}

const args = parseArgs(process.argv.slice(2))

if (!args.email || !args.name) {
  throw new Error('--email and --name are required.')
}

const role = args.role ?? 'agent'
if (role !== 'agent' && role !== 'manager') {
  throw new Error(`--role must be 'agent' or 'manager', got '${role}'`)
}

const status = args.status ?? (role === 'manager' ? 'graduated' : 'pending_first_login')

const ref = new URL(url).host.split('.')[0]
const connectionString = `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-1-us-east-2.pooler.supabase.com:5432/postgres`

async function main() {
  const client = new Client({ connectionString })
  await client.connect()

  let manager_id: string | null = null
  if (args['manager-email']) {
    const { rows } = await client.query<{ id: string }>(
      `SELECT id FROM agents WHERE email = $1`,
      [args['manager-email']],
    )
    if (rows.length === 0) {
      throw new Error(`Manager email ${args['manager-email']} not found in agents table`)
    }
    manager_id = rows[0].id
  }

  const { rows } = await client.query<{ id: string; email: string }>(
    `INSERT INTO agents (email, full_name, role, manager_id, onboarding_status, graduated_at, hire_date)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     ON CONFLICT (email) DO UPDATE
       SET full_name = EXCLUDED.full_name,
           role = EXCLUDED.role,
           manager_id = EXCLUDED.manager_id,
           onboarding_status = EXCLUDED.onboarding_status,
           graduated_at = EXCLUDED.graduated_at,
           hire_date = EXCLUDED.hire_date
     RETURNING id, email`,
    [
      args.email,
      args.name,
      role,
      manager_id,
      status,
      status === 'graduated' ? new Date().toISOString() : null,
      args['hire-date'] ?? null,
    ],
  )
  console.log(`✓ ${rows[0].email} provisioned as ${role} (${rows[0].id})`)

  await client.end()
}

function parseArgs(argv: string[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if (a.startsWith('--')) {
      const key = a.slice(2)
      const val = argv[i + 1]
      if (!val || val.startsWith('--')) {
        throw new Error(`Flag ${a} expects a value`)
      }
      out[key] = val
      i++
    }
  }
  return out
}

main().catch((err) => {
  console.error('✗ seed-agent failed:')
  console.error(err)
  process.exit(1)
})
