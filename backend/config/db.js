const mongoose = require("mongoose");

/**
 * Vercel runs this backend as a serverless function. Every cold start would
 * otherwise open a brand-new MongoDB connection, and Node module state is
 * reused across warm invocations, so we cache the connection (promise) on
 * the `global` object. This avoids exhausting MongoDB Atlas' connection
 * limit under load. See: https://mongoosejs.com/docs/lambda.html
 */
let cached = global.__mongooseConn;
if (!cached) {
    cached = global.__mongooseConn = { conn: null, promise: null };
}

const connectDB = async () => {
    if (cached.conn) {
        return cached.conn;
    }

    const uri = process.env.MONGO_URI;
    if (!uri) {
        // Throw instead of process.exit(1): exiting the process inside a
        // serverless function kills the whole Lambda invocation in a way
        // that produces opaque 500s. Throwing lets Express's error handler
        // (or the caller) return a proper JSON error response.
        throw new Error("MONGO_URI is not defined in environment variables");
    }

    if (!cached.promise) {
        cached.promise = mongoose
            .connect(uri, {
                bufferCommands: false,
                maxPoolSize: 10,
            })
            .then((mongooseInstance) => {
                console.log(
                    `MongoDB connected: ${mongooseInstance.connection.host}/${mongooseInstance.connection.name}`,
                );
                return mongooseInstance;
            });
    }

    try {
        cached.conn = await cached.promise;
    } catch (error) {
        cached.promise = null;
        throw error;
    }

    return cached.conn;
};

module.exports = connectDB;
