const { signAccessToken } = require('../../src/services/token.service');

// Authorization header for a user document.
const bearer = (user) => ({ Authorization: `Bearer ${signAccessToken(user)}` });

module.exports = { bearer };
