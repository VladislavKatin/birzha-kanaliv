'use strict';

/**
 * Store uploaded avatars in the database instead of the local disk.
 * Hosting disks (Render free tier) are wiped on every restart, so files in
 * server/uploads disappeared and avatars became broken images.
 */
module.exports = {
    async up(queryInterface) {
        await queryInterface.sequelize.query(`
            CREATE TABLE IF NOT EXISTS user_avatars (
                "userId" UUID PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
                "mimeType" VARCHAR(50) NOT NULL,
                data BYTEA NOT NULL,
                "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT NOW()
            );
        `);
    },

    async down(queryInterface) {
        await queryInterface.sequelize.query('DROP TABLE IF EXISTS user_avatars;');
    },
};
