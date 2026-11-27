// @ts-check
// The app root: names the Prisma Cloud project ("finder-api"), declares the
// database resource and the platform variables the operator sets, and wires
// the api service.
import { appRoot } from "@prisma/composer";
import { variable } from "@prisma/composer-prisma-cloud";
import { dataContract, postgres } from "@prisma/composer-prisma-cloud/orm";
import service from "./service.mjs";
import contractJson from "./prisma/contract.json" with { type: "json" };

const contract = dataContract(contractJson);

export default appRoot("finder-api", ({ provision }) => {
  const db = provision(postgres({ name: "db", contract, config: "./prisma.config.ts" }));

  const jwtSecret = provision(variable.secret({ name: "JWT_SECRET" })); // Signs auth tokens.
  const publicBaseUrl = provision(variable({ name: "PUBLIC_BASE_URL" })); // Public base URL used in verification and reset email links.
  const corsOrigins = provision(variable({ name: "CORS_ORIGINS" })); // Comma-separated list of frontend origins allowed by CORS.
  const passwordResetUrl = provision(variable({ name: "PASSWORD_RESET_URL" })); // Frontend page that completes a password reset.
  const emailProvider = provision(variable({ name: "EMAIL_PROVIDER" })); // Email delivery provider: resend, smtp or disabled.
  const emailFrom = provision(variable({ name: "EMAIL_FROM" })); // From address for outgoing email.
  const resendApiKey = provision(variable.secret({ name: "RESEND_API_KEY" })); // API key for the Resend email provider.
  const smtpHost = provision(variable({ name: "SMTP_HOST" })); // Host of the SMTP email provider.
  const smtpPort = provision(variable({ name: "SMTP_PORT" })); // Port of the SMTP email provider.
  const smtpUser = provision(variable({ name: "SMTP_USER" })); // Username for the SMTP email provider.
  const smtpPassword = provision(variable.secret({ name: "SMTP_PASSWORD" })); // Password for the SMTP email provider.
  const smtpSecure = provision(variable({ name: "SMTP_SECURE" })); // Whether SMTP uses implicit TLS ("true") or not ("false").

  provision(service, {
    deps: { db },
    input: {
      jwtSecret,
      publicBaseUrl,
      corsOrigins,
      passwordResetUrl,
      emailProvider,
      emailFrom,
      resendApiKey,
      smtpHost,
      smtpPort,
      smtpUser,
      smtpPassword,
      smtpSecure,
    },
  });
});
