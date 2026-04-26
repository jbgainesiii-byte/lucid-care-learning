// One-shot helper to apply SQL files to the Supabase Postgres database.
// Usage: SUPABASE_DB_PASSWORD=... tsx scripts/apply-migration.ts <file1.sql> [file2.sql ...]
//
// Connection string format pulls the project ref out of NEXT_PUBLIC_SUPABASE_URL.

import { readFileSync } from 'node:fs'
import { Client } from 'pg'

const password = process.env.SUPABASE_DB_PASSWORD
const url = process.env.NEXT_PUBLIC_SUPABASE_URL

if (!password) throw new Error('Set SUPABASE_DB_PASSWORD before running.')
if (!url) throw new Error('Set NEXT_PUBLIC_SUPABASE_URL before running.')

const ref = new URL(url).host.split('.')[0]
// Use the IPv4-friendly Session Pooler (port 5432, user postgres.<ref>)
const connectionString = `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-1-us-east-2.pooler.supabase.com:5432/postgres`

const files = process.argv.slice(2)
if (files.length === 0) throw new Error('Pass at least one SQL file path.')

async function main() {
  const client = new Client({ connectionString })
  await client.connect()
  console.log(`→ Connected to ${ref}`)

  for (const file of files) {
    console.log(`→ Applying ${file}...`)
    const sql = readFileSync(file, 'utf-8')
    await client.query(sql)
    console.log(`  ✓ Applied`)
  }

  await client.end()
  console.log('✓ Migration complete.')
}

main().catch((err) => {
  console.error('✗ Migration failed:')
  console.error(err)
  process.exit(1)
})
