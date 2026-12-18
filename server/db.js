// Ligação ao PostgreSQL. A morada vem da variável DATABASE_URL (.env em local; Vercel em produção).
import 'dotenv/config'
import pg from 'pg'

export const pool = new pg.Pool({
  connectionString: process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/certforum',
  max: process.env.VERCEL ? 3 : 10, // na Vercel cada função abre poucas ligações
})
