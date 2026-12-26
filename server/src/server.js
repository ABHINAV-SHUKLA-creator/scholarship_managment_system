import mongoose from "mongoose";
import env from "./config/env.js";
import { connect } from "./config/db.js";
import app from "./app.js";

await connect();

const server = app.listen(env.PORT, () => {
  console.log(`Server running on http://localhost:${env.PORT} (${env.NODE_ENV})`);
});

// close the HTTP server and the database cleanly on Ctrl+C / deploy
const shutdown = (signal) => {
  console.log(`${signal} received, shutting down...`);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
};
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
