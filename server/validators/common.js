const { z } = require('zod');

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid resource id');
const optionalDate = z.union([z.string().datetime({ offset: true }), z.literal(''), z.null()]).optional();

module.exports = { z, objectId, optionalDate };
