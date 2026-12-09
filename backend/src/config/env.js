import "dotenv/config";

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid port number");
const allowedOrigins = (process.env.CLIENT_URL || "http://localhost:3000").split(",").map((value) => value.trim()).filter(Boolean);
for (const origin of allowedOrigins) {
  if (!/^https?:\/\/[^/]+$/.test(origin)) throw new Error("CLIENT_URL must contain valid origins");
}
export const env = { port, nodeEnv: process.env.NODE_ENV || "development", mongoUri: process.env.MONGODB_URI || "", jwtSecret: process.env.JWT_SECRET || "", allowedOrigins, mail: { host: process.env.SMTP_HOST || "smtp.gmail.com", port: Number(process.env.SMTP_PORT || 465), user: process.env.SMTP_USER || "", pass: process.env.SMTP_PASS || "", from: process.env.MAIL_FROM || process.env.SMTP_USER || "" } };
