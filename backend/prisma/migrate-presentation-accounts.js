/**
 * Renombra cuentas de la presentacion sin recrear datos ni modificar relaciones.
 * Solo afecta las 11 cuentas listadas; conserva IDs, productos, solicitudes y chat.
 * Ejecutar una vez en la BD local de ensayo.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();
const names = ["admin", "ana", "luis", "carlos", "maria", "pedro", "sofia", "valeria", "mateo", "inicial", "bloqueado"];
const password = process.env.INTIDO_DEMO_PASSWORD || "Demo1234";

async function main() {
  if (process.env.INTIDO_DEMO_MIGRATE !== "YES") {
    throw new Error("Falta INTIDO_DEMO_MIGRATE=YES");
  }

  const changes = [];
  for (const name of names) {
    const previous = `d-${name}@utp.edu.pe`;
    const target = `${name}@utp.edu.pe`;

    const [oldUser, newUser] = await Promise.all([
      prisma.usuario.findUnique({ where: { correo: previous } }),
      prisma.usuario.findUnique({ where: { correo: target } })
    ]);

    if (oldUser && newUser) {
      throw new Error(`Conflicto: ya existen ambas cuentas para ${name}. No se cambió ninguna.`);
    }
    if (!oldUser && !newUser) {
      throw new Error(`No existe ninguna cuenta preparada para ${name}. No se cambió ninguna.`);
    }

    changes.push({ id: (oldUser ?? newUser).id, correo: target });
  }

  const contrasenaHash = await bcrypt.hash(password, 12);
  await prisma.$transaction(
    changes.map(({ id, correo }) =>
      prisma.usuario.update({ where: { id }, data: { correo, contrasenaHash } })
    )
  );

  console.log("Cuentas actualizadas sin modificar IDs ni relaciones:");
  for (const { correo } of changes) console.log(" - " + correo);
  console.log("Contraseña de ensayo: " + password);
}

main()
  .catch(error => { console.error(error); process.exitCode = 1; })
  .finally(async () => prisma.$disconnect());
