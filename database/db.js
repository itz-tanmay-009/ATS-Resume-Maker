const mysql = require("mysql2/promise");

const databaseName = process.env.DB_NAME || "ats_resume_maker";
const connectionOptions = {
    host: process.env.DB_HOST || "127.0.0.1",
    password: process.env.DB_PASSWORD || "",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

let poolPromise = null;

function createTableSql() {
    return `
        CREATE TABLE IF NOT EXISTS resumes (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL DEFAULT '',
            title VARCHAR(255) NOT NULL DEFAULT '',
            email VARCHAR(255) NOT NULL DEFAULT '',
            phone VARCHAR(255) NOT NULL DEFAULT '',
            location VARCHAR(255) NOT NULL DEFAULT '',
            summary LONGTEXT,
            skills LONGTEXT,
            education LONGTEXT,
            experience LONGTEXT,
            projects LONGTEXT,
            certifications LONGTEXT,
            achievements LONGTEXT,
            linkedin VARCHAR(500) NOT NULL DEFAULT '',
            github VARCHAR(500) NOT NULL DEFAULT '',
            job_description LONGTEXT,
            template VARCHAR(64) NOT NULL DEFAULT 'classic-template',
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `;
}

function createUsersTableSql() {
    return `
        CREATE TABLE IF NOT EXISTS users (
            id VARCHAR(64) PRIMARY KEY,
            name VARCHAR(255) NOT NULL DEFAULT '',
            email VARCHAR(255) NOT NULL UNIQUE,
            password_hash VARCHAR(255) NOT NULL,
            created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )
    `;
}

async function initializePool() {
    if (poolPromise) {
        return poolPromise;
    }

    poolPromise = (async () => {
        const bootstrap = mysql.createPool(connectionOptions);
        await bootstrap.query("CREATE DATABASE IF NOT EXISTS ??", [databaseName]);
        await bootstrap.end();

        const pool = mysql.createPool({
            ...connectionOptions,
            database: databaseName
        });

        await pool.query(createTableSql());
        await pool.query(createUsersTableSql());
        return pool;
    })().catch((error) => {
        poolPromise = null;
        throw error;
    });

    return poolPromise;
}

async function query(sql, values = []) {
    const pool = await initializePool();
    return pool.query(sql, values);
}

module.exports = {
    databaseName,
    initializePool,
    query
};
