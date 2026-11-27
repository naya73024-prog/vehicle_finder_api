// Compute entry: the service the platform boots. It reads its port, database
// binding and input from the Composer service declaration (service.mjs),
// never from environment variables or files.
import { createApp } from "./app.js";
import { createDatabase } from "./config/db.js";
import { loadDatabaseConfig } from "./config/env.js";
import { createEmailService } from "./services/emailService.js";
import logger from "./utils/logger.js";
import service from "./service.mjs";

const input = service.input();
const port = service.port();


const emailProvider = ["resend", "smtp"].includes(input.emailProvider) ? input.emailProvider : "disabled";
const config = {
  production: true,
  environment: "production",
  platform: "compute",
  port,
  host: "0.0.0.0",
  baseUrl: input.publicBaseUrl || service.origin(),
  resetUrl: input.passwordResetUrl || undefined,
  jwtSecret: input.jwtSecret.expose(),
  emailProvider,
  smtpPort: Number.parseInt(input.smtpPort || "", 10) || 587,
  ...loadDatabaseConfig({ MONGODB_URI: input.mongoUri.expose(), MONGODB_DB_NAME: input.mongoDbName || "vehicle_finder", DB_TIMEOUT_MS: "30000" }),
  corsOrigins: String(input.corsOrigins || "").split(",").map((entry) => entry.trim()).filter(Boolean),
};

const emailEnv = {
  EMAIL_FROM: input.emailFrom,
  RESEND_API_KEY: input.resendApiKey?.expose(),
  SMTP_HOST: input.smtpHost,
  SMTP_USER: input.smtpUser,
  SMTP_PASSWORD: input.smtpPassword?.expose(),
  SMTP_SECURE: input.smtpSecure,
};

const database = createDatabase(config);
const emailService = createEmailService(config, emailEnv);
const app = createApp({ config, database, emailService });
const server = app.listen(port, "0.0.0.0");
server.once("listening", () => {
  logger.info("server.started", { port, host: "0.0.0.0", environment: config.environment });
});
server.requestTimeout = 30000;
server.headersTimeout = 15000;
let stopping = false;
function shutdown(reason, exitCode = 0) {
  if (stopping) return;
  stopping = true;
  logger.info("server.stopping", { reason });
  const deadline = setTimeout(() => process.exit(1), 10000);
  deadline.unref();
  server.close(async () => {
    try {
      emailService.close();
      await database.close();
    } catch (error) {
      logger.error("server.shutdown_failed", { error });
      exitCode = 1;
    }
    clearTimeout(deadline);
    process.exitCode = exitCode;
  });
}
server.on("error", (error) => {
  logger.error("server.listen_failed", { error });
  shutdown("listen_error", 1);
});
process.once("SIGTERM", () => shutdown("SIGTERM"));
process.once("SIGINT", () => shutdown("SIGINT"));
process.once("uncaughtException", (error) => {
  logger.error("process.uncaught_exception", { error });
  shutdown("uncaughtException", 1);
});
process.once("unhandledRejection", (error) => {
  logger.error("process.unhandled_rejection", { error });
  shutdown("unhandledRejection", 1);
});
export default server;
