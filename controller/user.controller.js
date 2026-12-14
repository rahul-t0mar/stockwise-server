import prisma from "../db/db.config.js";
import { hashPassword } from "../lib/userPassword.js";

export const createUser = async (req, res) => {
  const { name, email, password } = req.body;

  const findUser = await prisma.user.findUnique({
    where: {
      email: email,
    },
  });

  if (findUser) {
    return res.json({
      status: 400,
      message: "This email already exist. Please try with a new email address.",
    });
  }

  const hashedPassword = hashPassword(password);

  const newUser = await prisma.user.create({
    data: {
      name,
      email,
      hashedPassword,
    },
  });
};
