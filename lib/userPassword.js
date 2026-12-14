import "server-only";
import bcrypt from "bcrypt";

const COST = 12;

export function isPasswordTooLong(password) {
  return Buffer.byteLength(password, "utf8") > 72;
}

export async function hashPassword(password) {
  if (isPasswordTooLong(password)) {
    throw new Error("Password is too long");
  }
  return bcrypt.hash(password, COST);
}

export async function verifyPassword(hash, password) {
  if (isPasswordTooLong(password)) return false;
  return bcrypt.compare(password, hash);
}

