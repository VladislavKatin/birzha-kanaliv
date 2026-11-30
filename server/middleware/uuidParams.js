const { validate: isUuid } = require('uuid');

/**
 * Route params that are database UUIDs. A malformed value used to reach
 * Postgres and fail with "invalid input syntax for type uuid" -> HTTP 500.
 * Now such requests get a clean 404 before hitting the database.
 */
function rejectInvalidUuidParam(req, res, next, value) {
    if (isUuid(String(value || ''))) {
        return next();
    }
    return res.status(404).json({ error: 'Not found' });
}

function registerUuidParams(router, paramNames) {
    paramNames.forEach((name) => router.param(name, rejectInvalidUuidParam));
    return router;
}

module.exports = {
    rejectInvalidUuidParam,
    registerUuidParams,
};
