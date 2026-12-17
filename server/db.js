// Ligação ao PostgreSQL. A morada vem do ficheiro .env (variável DATABASE_URL).
import 'dotenv/config'
import pg from 'pg'

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/certforum',
})
