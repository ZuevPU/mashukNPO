import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';
import * as schema from './schema.js';
import 'dotenv/config';

const connectionString = process.env.DATABASE_URL!;
const client = postgres(connectionString, {
  ssl: { rejectUnauthorized: false },
  connect_timeout: 30,
  idle_timeout: 0,
  max: 1,
  prepare: false,
});
export const db = drizzle(client, { schema });
