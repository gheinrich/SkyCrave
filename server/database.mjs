import pg from 'pg';
import { getConnectionString } from '@netlify/database';

let pool;
export function productionDatabase() {
  pool ??= new pg.Pool({ connectionString: getConnectionString(), max: 3,
    connectionTimeoutMillis: 8000, idleTimeoutMillis: 10000 });
  return {
    query: (sql, args) => pool.query(sql, args),
    async transaction(work) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await work(client);
        await client.query('COMMIT');
        return result;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally { client.release(); }
    }
  };
}
