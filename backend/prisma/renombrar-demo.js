import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const people = ["admin", "ana", "luis", "carlos", "maria", "pedro", "sofia", "valeria", "mateo", "inicial", "bloqueado"];

async function main() {
  const hash = await bcrypt.hash("Demo1234", 12);
  for (const name of people) {
    const source = "d-" + name + "@utp.edu.pe";
    const target = name + "@utp.edu.pe";
    const user = await prisma.usuario.findUnique({ where: { correo: source } });
    if (!user) continue;
    const exists = await prisma.usuario.findUnique({ where: { correo: target } });
    if (exists) throw new Error("Ya existe " + target);
    await prisma.usuario.update({ where: { id: user.id }, data: { correo: target, contrasenaHash: hash } });
    console.log(target);
  }
}

main().catch(console.error).finally(() => prisma.$disconnect());
