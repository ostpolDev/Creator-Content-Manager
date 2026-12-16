require('dotenv').config();

// Update with your config settings.

/**
 * @type { Object.<string, import("knex").Knex.Config> }
 */
module.exports = {

    development: {
        client: 'postgresql',
        connection: {
            database: process.env.CREATOR_PGDATABASE_DEV || process.env.CREATOR_PGDATABASE,
            user: process.env.CREATOR_PGUSER,
            password: process.env.CREATOR_PGPASSWORD,
            host: process.env.CREATOR_PGHOST_DEV || process.env.CREATOR_PGHOST
        },
        pool: {
            min: 2,
            max: 10
        },
        migrations: {
            tableName: 'knex_migrations'
        }
    },
    production: {
        client: 'postgresql',
        connection: {
            database: process.env.CREATOR_PGDATABASE,
            user: process.env.CREATOR_PGUSER,
            password: process.env.CREATOR_PGPASSWORD,
            host: process.env.CREATOR_PGHOST
        },
        pool: {
            min: 2,
            max: 10
        },
        migrations: {
            tableName: 'knex_migrations'
        }
    }

};
