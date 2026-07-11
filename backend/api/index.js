// Vercel serverless entry point.
//
// Vercel's Node.js runtime treats any file under /api as a serverless
// function and expects it to export a request handler. An Express app
// instance IS a valid (req, res) handler, so we simply re-export the app
// built in ../server.js. Requiring it here (rather than duplicating the
// app setup) also triggers server.js's `require.main === module` guard to
// evaluate to false, so it never calls app.listen() in this environment.
const app = require("../server");

module.exports = app;
