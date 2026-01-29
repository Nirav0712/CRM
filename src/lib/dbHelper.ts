import db from './db';
import { PoolConnection } from 'mysql2/promise';

/**
 * Execute a database query with automatic connection management
 * This ensures connections are always returned to the pool
 */
export async function executeQuery<T = any>(
    sql: string,
    params?: any[]
): Promise<[T, any]> {
    let connection: PoolConnection | null = null;

    try {
        connection = await db.getConnection();
        const result = await connection.execute(sql, params);
        return result as [T, any];
    } finally {
        // Always release the connection back to the pool
        if (connection) {
            connection.release();
        }
    }
}

/**
 * Execute multiple queries in a transaction
 * Ensures all-or-nothing execution with automatic rollback on error
 */
export async function executeTransaction<T = any>(
    queries: Array<{ sql: string; params?: any[] }>
): Promise<T[]> {
    let connection: PoolConnection | null = null;

    try {
        connection = await db.getConnection();
        await connection.beginTransaction();

        const results: T[] = [];
        for (const query of queries) {
            const [result] = await connection.execute(query.sql, query.params);
            results.push(result as T);
        }

        await connection.commit();
        return results;
    } catch (error) {
        if (connection) {
            await connection.rollback();
        }
        throw error;
    } finally {
        if (connection) {
            connection.release();
        }
    }
}
