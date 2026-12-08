import { createServer } from "node:http";
import { Server } from "socket.io";
import { app } from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/database.js";
import "./models/index.js";
import { configureRegistrationSockets } from "./sockets/registration.js";

const httpServer = createServer(app);
const io = new Server(httpServer, { cors: { origin: env.allowedOrigins, credentials: true }, allowRequest: (request, callback) => { const origin = request.headers.origin; callback(null, !origin || env.allowedOrigins.includes(origin)); } });
app.set("io", io);
configureRegistrationSockets(io);
await connectDatabase();
httpServer.listen(env.port, () => console.info(`API listening on port ${env.port}`));

let shuttingDown = false;
async function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.info(`Received ${signal}; shutting down`);
  const timeout = setTimeout(() => process.exit(1), 10000);
  timeout.unref();
  io.close();
  httpServer.close(async () => { await disconnectDatabase(); clearTimeout(timeout); process.exit(0); });
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
