// @ts-check
// The service declaration: the running unit the deploy ships. The app's
// runtime entry (dist/compute.mjs) imports this file to read its database
// binding and its input, so it must be part of the build output.
import node from "@prisma/composer/node";
import { compute } from "@prisma/composer-prisma-cloud";
import { field, secretString } from "@prisma/composer/arktype";
import { type } from "arktype";


export default compute({
  name: "api",
  deps: {},

  build: node({ module: import.meta.url, dir: "dist", entry: "compute.mjs", dependencies: "external" }),
  input: type({
    mongoUri: secretString(),
    "mongoDbName?": field(type("string")),
    jwtSecret: secretString(),
    "publicBaseUrl?": field(type("string")),
    "corsOrigins?": field(type("string")),
    "passwordResetUrl?": field(type("string")),
    "emailProvider?": field(type("string")),
    "emailFrom?": field(type("string")),
    "resendApiKey?": secretString(),
    "smtpHost?": field(type("string")),
    "smtpPort?": field(type("string")),
    "smtpUser?": field(type("string")),
    "smtpPassword?": secretString(),
    "smtpSecure?": field(type("string")),
  }),
});
