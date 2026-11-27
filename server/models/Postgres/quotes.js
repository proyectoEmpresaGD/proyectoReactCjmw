import { postgresOptions } from '../../config/postgres.js';
// models/Postgres/quotes.js
import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new pg.Pool(postgresOptions());

export class QuotesModel {
    static async insertMetadata({ ref, sha256, size, mime, blobUrl, total = null, email = null }) {
        const { rowCount } = await pool.query(
            `INSERT INTO quotes (ref, sha256, size, mime, blob_url, total, email)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       ON CONFLICT (ref) DO NOTHING`,
            [ref, sha256, size, mime, blobUrl, total, email]
        );
        return rowCount === 1;
    }

    static async findByRef(ref) {
        const { rows } = await pool.query('SELECT ref, sha256, size, mime, created_at FROM quotes WHERE ref=$1', [ref]);
        return rows[0] ?? null;
    }
}
