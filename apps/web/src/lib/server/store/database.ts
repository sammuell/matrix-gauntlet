/** The connection pool to the hosting's MariaDB. Times are read and written as UTC (data-model). */

import mysql from 'mysql2/promise';

export type Pool = mysql.Pool;

export function connect(databaseUrl: string): Pool {
  return mysql.createPool({ uri: databaseUrl, timezone: 'Z' });
}

export async function ping(pool: Pool): Promise<void> {
  await pool.query('SELECT 1');
}
