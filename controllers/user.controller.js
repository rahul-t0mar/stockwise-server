import jwt from "jsonwebtoken";
import { prisma } from "../lib/prisma.js";
import {
  validPassword,
  hashPassword,
  verifyPassword,
} from "../utils/password.js";

const select = { id: true, name: true, email: true, phone: true };
const cookie = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
};
const text = (v) => (typeof v === "string" ? v.trim() : "");

export async function createUser(req, res) {
  const { password } = req.body ?? {};
  const name = text(req.body?.name);
  const email = text(req.body?.email).toLowerCase();
  const phone = text(req.body?.phone) || null;

  if (!name || !email.includes("@") || !validPassword(password)) {
    return res.status(400).json({
      message: "Enter a name, valid email and password (8+ characters)",
    });
  }

//   *Handles the concurrent request to create from the same account and dont leave the request hanging as a hanging request can lead to the crashing of node process.
  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        phone: phone || null,
        hashedPassword: await hashPassword(password),
      },
      select,
    });
    res.status(201).json(user);
  } catch (error) {
    if (error.code === "P2002")
      return res.status(409).json({ message: "Email already exists" });
    throw error;
  }
}

export async function login(req, res) {
  const email = text(req.body?.email).toLowerCase();
  const password = req.body?.password;
  const user = email
    ? await prisma.user.findUnique({ where: { email } })
    : null;

  if (
    !user ||
    !validPassword(password) ||
    !(await verifyPassword(user.hashedPassword, password))
  ) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const token = jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
  res.cookie("token", token, { ...cookie, maxAge: 86_400_000 });
  res.json({ id: user.id, name: user.name, email: user.email });
}

export async function getUser(req, res) {
  const user = await prisma.user.findUnique({
    where: { id: req.userId },
    select,
  });
  if (!user) return res.status(404).json({ message: "User not found" });
  res.json(user);
}

export async function updateUser(req, res) {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(404).json({ message: "User not found" });

  const { password, currentPassword } = req.body ?? {};
  const name = text(req.body?.name);
  const email = text(req.body?.email).toLowerCase();
  const data = {};

  if (name) data.name = name;
  if (req.body?.phone !== undefined) data.phone = text(req.body.phone) || null;
  if (email && email !== user.email) {
    if (!email.includes("@"))
      return res.status(400).json({ message: "Invalid email" });
    data.email = email;
  }

  // changing email or password needs the current password
  if (data.email || password !== undefined) {
    if (
      typeof currentPassword !== "string" ||
      !(await verifyPassword(user.hashedPassword, currentPassword))
    ) {
      return res.status(403).json({ message: "Current password is incorrect" });
    }
  }
  if (password !== undefined) {
    if (!validPassword(password))
      return res.status(400).json({ message: "Invalid new password" });
    data.hashedPassword = await hashPassword(password);
  }

  try {
    res.json(
      await prisma.user.update({ where: { id: user.id }, data, select }),
    );
  } catch (error) {
    if (error.code === "P2002")
      return res.status(409).json({ message: "Email already exists" });
    throw error;
  }
}

export async function deleteUser(req, res) {
  try {
    await prisma.user.deleteMany({ where: { id: req.userId } });
  } catch (error) {
    if (error.code === "P2003")
      return res
        .status(409)
        .json({ message: "Users with orders cannot be deleted" });
    throw error;
  }
  res.clearCookie("token", cookie).status(204).end();
}

export function logout(req, res) {
  res.clearCookie("token", cookie).status(204).end();
}
