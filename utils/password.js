import bcrypt from "bcrypt";

export const validPassword = (p) =>
  typeof p === "string" && p.length >= 8 && Buffer.byteLength(p) <= 72;

export const hashPassword = (p) => bcrypt.hash(p, 12);
export const verifyPassword = (hash, p) => bcrypt.compare(p, hash);
