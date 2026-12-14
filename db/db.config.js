import { PrismaClient } from "@prisma/client";

const prisma = PrismaClient({
  log: ["query"],
});

export default prisma;
