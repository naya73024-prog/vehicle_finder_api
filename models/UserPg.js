// The user model over the Prisma ORM 8 client the service declaration
// provides. It implements the same interface as models/User.js, so the
// controllers keep their behavior.
const publicFields = ["id", "full_name", "email", "phone_number", "is_email_verified", "created_at"];

function serialize(row) {
  if (!row) return undefined;
  const { id, ...fields } = row;
  return { user_id: id, ...fields };
}

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function idOrUndefined(id) {
  // As the Mongo model's idFilter: a malformed id matches no user.
  return typeof id === "string" && uuidPattern.test(id) ? id : undefined;
}

function uniqueViolation(error) {
  // The error handler maps code 11000 to a 409 duplicate response.
  const mapped = new Error("A unique constraint on the users table was violated");
  mapped.code = 11000;
  mapped.cause = error;
  return mapped;
}

function isUniqueViolation(error) {
  for (let cause = error; cause; cause = cause.cause) {
    // Prisma's P2002, Postgres's unique_violation.
    if (cause.code === "P2002" || cause.code === "23505") return true;
  }
  return false;
}

function createPgUserModel(client) {
  const users = client.orm.public.User;
  return {
    async getUserById(id) {
      id = idOrUndefined(id);
      if (!id) return undefined;
      return serialize(await users.select(...publicFields).first({ id }));
    },
    async getUserByEmail(email) {
      // No projection, as the Mongo model: the caller needs password_hash.
      return serialize(await users.first({ email }));
    },
    async createUser(data) {
      try {
        const row = await users.select(...publicFields).create({
          full_name: data.full_name,
          email: data.email.trim().toLowerCase(),
          phone_number: data.phone_number || null,
          password_hash: data.password_hash,
          verification_token_hash: data.verification_token_hash,
          verification_token_expires: data.verification_token_expires,
        });
        return serialize(row);
      } catch (error) {
        if (isUniqueViolation(error)) throw uniqueViolation(error);
        throw error;
      }
    },
    async verifyEmail(hash) {
      return serialize(await users
        .where((u) => u.verification_token_hash.eq(hash))
        .where((u) => u.verification_token_expires.gt(new Date()))
        .select("id", "full_name", "email", "is_email_verified")
        .update({ is_email_verified: true, verification_token_hash: null, verification_token_expires: null }));
    },
    async getUserForPasswordReset(email) {
      return serialize(await users.select("id", "email").first({ email }));
    },
    async saveResetToken(id, hash, expires) {
      id = idOrUndefined(id);
      if (!id) return undefined;
      return serialize(await users
        .where({ id })
        .select("id")
        .update({ reset_token_hash: hash, reset_token_expires: expires }));
    },
    async resetPassword(hash, passwordHash) {
      return serialize(await users
        .where((u) => u.reset_token_hash.eq(hash))
        .where((u) => u.reset_token_expires.gt(new Date()))
        .select("id")
        .update({ password_hash: passwordHash, reset_token_hash: null, reset_token_expires: null }));
    },
    async updateUser(id, name, phone) {
      id = idOrUndefined(id);
      if (!id) return undefined;
      const fields = {};
      if (name != null) fields.full_name = name;
      if (phone != null) fields.phone_number = phone;
      if (!Object.keys(fields).length) {
        return serialize(await users.select(...publicFields).first({ id }));
      }
      return serialize(await users.select(...publicFields).where({ id }).update(fields));
    },
    async getPasswordHash(id) {
      id = idOrUndefined(id);
      if (!id) return undefined;
      return serialize(await users.select("id", "password_hash").first({ id }));
    },
    async updatePassword(id, hash, currentHash) {
      id = idOrUndefined(id);
      if (!id) return undefined;
      return serialize(await users
        .where((u) => u.id.eq(id))
        .where((u) => u.password_hash.eq(currentHash))
        .select("id")
        .update({ password_hash: hash, reset_token_hash: null, reset_token_expires: null }));
    },
    async saveVerificationToken(id, hash, expires) {
      id = idOrUndefined(id);
      if (!id) return undefined;
      return serialize(await users
        .where((u) => u.id.eq(id))
        .where((u) => u.is_email_verified.eq(false))
        .select("id")
        .update({ verification_token_hash: hash, verification_token_expires: expires }));
    },
  };
}

module.exports = { createPgUserModel };
