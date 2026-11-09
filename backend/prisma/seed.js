import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const main = async () => {
  const passwordHash = await bcrypt.hash("Demo1234", 12);

  const limaCentro = await prisma.sede.upsert({
    where: { nombre: "Lima Centro" },
    update: { direccion: "Lima, Perú", estaActivo: true },
    create: { nombre: "Lima Centro", direccion: "Lima, Perú" }
  });

  const limaNorte = await prisma.sede.upsert({
    where: { nombre: "Lima Norte" },
    update: { direccion: "Lima, Perú", estaActivo: true },
    create: { nombre: "Lima Norte", direccion: "Lima, Perú" }
  });

  const tecnologia = await prisma.categoria.upsert({
    where: { nombre: "Tecnología" },
    update: { descripcion: "Equipos y accesorios tecnológicos.", estaActivo: true },
    create: { nombre: "Tecnología", descripcion: "Equipos y accesorios tecnológicos." }
  });

  // RN-05: Categoría especial para la demostración de tres imágenes.
  await prisma.categoria.upsert({
    where: { nombre: "Electrónica" },
    update: { descripcion: "Dispositivos electrónicos.", estaActivo: true },
    create: { nombre: "Electrónica", descripcion: "Dispositivos electrónicos." }
  });

  const libros = await prisma.categoria.upsert({
    where: { nombre: "Libros" },
    update: { descripcion: "Libros y material académico.", estaActivo: true },
    create: { nombre: "Libros", descripcion: "Libros y material académico." }
  });

  const ana = await prisma.usuario.upsert({
    where: { correo: "ana@utp.edu.pe" },
    update: {},
    create: {
      sedeId: limaCentro.id,
      nombres: "Ana",
      apellidos: "Torres",
      correo: "ana@utp.edu.pe",
      contrasenaHash: passwordHash
    }
  });

  const luis = await prisma.usuario.upsert({
    where: { correo: "luis@utp.edu.pe" },
    update: {},
    create: {
      sedeId: limaNorte.id,
      nombres: "Luis",
      apellidos: "Ramos",
      correo: "luis@utp.edu.pe",
      contrasenaHash: passwordHash
    }
  });

  await prisma.usuario.upsert({
    where: { correo: "admin@utp.edu.pe" },
    update: { rol: "ADMINISTRADOR" },
    create: {
      sedeId: limaCentro.id,
      nombres: "Admin",
      apellidos: "INTIDO",
      correo: "admin@utp.edu.pe",
      contrasenaHash: passwordHash,
      rol: "ADMINISTRADOR"
    }
  });

  if ((await prisma.producto.count()) === 0) {
    await prisma.producto.create({
      data: {
        usuarioId: ana.id,
        categoriaId: tecnologia.id,
        sedeId: limaCentro.id,
        titulo: "Calculadora científica",
        descripcion: "Calculadora científica en buen estado y lista para intercambio.",
        atributos: { create: [{ nombre: "Marca", valor: "Casio" }] },
        imagenes: {
          create: [{
            url: "https://http2.mlstatic.com/D_NQ_NP_725077-MLA99523879508_122025-O.webp",
            orden: 1
          }]
        }
      }
    });

    await prisma.producto.create({
      data: {
        usuarioId: luis.id,
        categoriaId: libros.id,
        sedeId: limaNorte.id,
        titulo: "Libro de programación",
        descripcion: "Libro introductorio de programación conservado y listo para intercambio.",
        atributos: { create: [{ nombre: "Idioma", valor: "Español" }] }
      }
    });
  }
};

main()
  .then(async () => prisma.$disconnect())
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
