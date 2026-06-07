import postgres from 'postgres';

const connectionString = 'postgresql://postgres.njsftgoxweoifzrheisy:rlT6hzJCH3qFB1iv@aws-0-eu-west-1.pooler.supabase.com:5432/postgres?sslmode=require';
const sql = postgres(connectionString, {
  ssl: { rejectUnauthorized: false },
  connect_timeout: 15,
  idle_timeout: 5,
  max: 1,
});

try {
  const result = await sql`SELECT 1 as connected`;
  console.log('SUCCESS:', result);
} catch (err) {
  console.error('ERROR:', err);
} finally {
  await sql.end();
}
