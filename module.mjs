// @ts-check
import { appRoot } from "@prisma/composer";
import { variable, generatedParam } from "@prisma/composer-prisma-cloud";
import service from "./service.mjs";

// Enable a provider only after its real sender and credentials are available.
// This keeps unrelated SMTP/Resend secrets out of the deployment requirements.
const emailMode = "disabled";

export default appRoot("finder-api", ({ provision }) => {
  const input = {
    mongoUri: provision(variable.secret({ name: "MONGODB_URI" })),
    // Generated once by Prisma and persisted across redeploys, never in Git.
    jwtSecret: generatedParam({ bytes: 48, redacted: true }),
    mongoDbName: "vehicle_finder",
    emailProvider: emailMode,
  };
  if (emailMode === "resend") {
    Object.assign(input, {
      emailFrom: provision(variable({ name: "EMAIL_FROM" })),
      resendApiKey: provision(variable.secret({ name: "RESEND_API_KEY" })),
    });
  } else if (emailMode === "smtp") {
    Object.assign(input, {
      emailFrom: provision(variable({ name: "EMAIL_FROM" })),
      smtpHost: provision(variable({ name: "SMTP_HOST" })),
      smtpPort: provision(variable({ name: "SMTP_PORT" })),
      smtpUser: provision(variable({ name: "SMTP_USER" })),
      smtpPassword: provision(variable.secret({ name: "SMTP_PASSWORD" })),
      smtpSecure: provision(variable({ name: "SMTP_SECURE" })),
    });
  }
  provision(service, { input });
});
