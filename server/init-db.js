// Cria as tabelas e carrega os dados iniciais (galeria e programa).
// Uso: npm run db:init   (o servidor também faz isto sozinho ao arrancar)
import { pool } from './db.js'
import { prepararBD } from './preparar.js'

try {
  await prepararBD()
  console.log('Base de dados pronta (tabelas criadas/verificadas e dados iniciais carregados).')
} catch (erro) {
  console.error('Erro ao preparar a base de dados:', erro.message)
  process.exitCode = 1
} finally {
  await pool.end()
}
