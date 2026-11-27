// The PostgreSQL database the app gets from its Composer service
// declaration: the schema is applied by the committed Prisma migrations, so
// the runtime only needs a health check and a close.
function createPgDatabase(client) {
  return {
    async check() {
      await client.orm.public.User.select("id").first();
    },
    async close() {
      await client.close();
    },
  };
}

module.exports = { createPgDatabase };
