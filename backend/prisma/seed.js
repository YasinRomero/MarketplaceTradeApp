import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const people = [
  ["Ana", "Torres", "ana"], ["Luis", "Mendoza", "luis"],
  ["Valeria", "Castro", "valeria"], ["Diego", "Ramírez", "diego"],
  ["Camila", "Rojas", "camila"], ["Sebastián", "Flores", "sebastian"]
];
const photos = [17135528,2905238,3747281,7718850,19403330,14976127,8447618,8251036,14152831,27911168,32063097,27618082,32063096,18269634,5192327,8716200,33533736,7395291,5905437,9403819,5538632,16400143,6958563,15422285].map(id => `https://images.pexels.com/photos/${id}/pexels-photo-${id}.jpeg?auto=compress&w=800`);
// Fotografías ilustrativas del catálogo original de Pexels.
const catalog = [
  ["Libro de cálculo diferencial", "Con ejercicios resueltos y apuntes. Busco material de programación.", 0],
  ["Mochila universitaria negra", "Compartimentos amplios y cierres en buen estado.", 1],
  ["Manual de técnicas de estudio", "Incluye métodos de organización para el semestre.", 0],
  ["Cuaderno cuadriculado", "Sin utilizar, ideal para ejercicios de matemática.", 1],
  ["Libro de álgebra lineal", "Material de consulta con ejemplos y ejercicios.", 0],
  ["Mochila para clases", "Ligera y cómoda para llevar libros.", 1],
  ["Guía de lectura académica", "Material para mejorar la comprensión de textos.", 0],
  ["Cuaderno de apuntes", "Hojas limpias y tapa resistente.", 1],
  ["Libro de estadística básica", "Contiene ejemplos de probabilidad.", 0],
  ["Mochila de uso diario", "Espacio para útiles y una botella.", 1],
  ["Libro de metodología de investigación", "Útil para preparar trabajos universitarios.", 0],
  ["Cuaderno para laboratorio", "Disponible para intercambio por material de estudio.", 1],
  ["Libro de física general", "Ejercicios de mecánica y movimiento.", 0],
  ["Mochila con bolsillos", "En buen estado, práctica para el campus.", 1],
  ["Guía de comunicación escrita", "Ejemplos de redacción y organización de ideas.", 0],
  ["Cuaderno de dibujo", "Para esquemas y apuntes de clase.", 1],
  ["Libro de matemática discreta", "Material de apoyo para informática.", 0],
  ["Mochila para biblioteca", "Cómoda para transportar material académico.", 1],
  ["Libro de introducción a la economía", "Conceptos básicos y ejercicios de repaso.", 0],
  ["Cuaderno universitario", "Disponible para cambiar por un libro.", 1],
  ["Libro de programación básica", "Conceptos de algoritmos y resolución de problemas.", 0],
  ["Mochila para el semestre", "Con espacio para cuadernos y accesorios.", 1],
  ["Libro de gestión de proyectos", "Material de consulta para trabajos en equipo.", 0],
  ["Cuaderno de planificación", "Para organizar entregas y horarios.", 1]
];

async function main() {
  if (photos.length !== catalog.length || new Set(photos).size !== catalog.length)
    throw new Error("Cada producto requiere una fotografía única.");
  if (process.argv.includes("--photos-only")) {
    const updated = await db.$transaction(async tx => {
      let count = 0;
      for (const [i, [titulo]] of catalog.entries()) {
        const product = await tx.producto.findFirst({ where: { titulo, usuario: { correo: people[Math.floor(i / 4)][2] + "@utp.edu.pe" } } });
        if (!product) continue;
        await tx.productoImagen.deleteMany({ where: { productoId: product.id } });
        await tx.productoImagen.create({ data: { productoId: product.id, url: photos[i], orden: 1 } });
        count++;
      }
      return count;
    }, { timeout: 120000 });
    console.log(JSON.stringify({ ok: true, productosActualizados: updated }));
    return;
  }
  if (process.env.INTIDO_DEMO_SEED !== "YES" || process.env.INTIDO_RESET_DATA !== "YES")
    throw new Error("Se requiere INTIDO_DEMO_SEED=YES e INTIDO_RESET_DATA=YES. Se eliminarán todos los registros.");
  const password = process.env.INTIDO_DEMO_PASSWORD;
  if (!password || password.length < 8) throw new Error("Define INTIDO_DEMO_PASSWORD (mínimo 8 caracteres).");
  const hash = await bcrypt.hash(password, 12);
  const counts = await db.$transaction(async (tx) => {
    // Orden inverso de dependencias; no elimina tablas ni reinicia IDs.
    for (const model of ["mensaje", "conversacion", "intercambio", "solicitudIntercambio",
      "productoImagen", "productoAtributo", "producto", "usuario", "categoria", "sede"])
      await tx[model].deleteMany();
    const campuses = [];
    for (const nombre of ["Lima Centro", "Lima Norte"])
      campuses.push(await tx.sede.create({ data: { nombre, direccion: "Lima, Perú" } }));
    const categories = [];
    for (const [nombre, descripcion] of [["Libros", "Libros y material académico"], ["Accesorios", "Mochilas y útiles personales"], ["Electrónica", "Dispositivos y accesorios electrónicos"]])
      categories.push(await tx.categoria.create({ data: { nombre, descripcion } }));
    const users = [];
    for (const [i, [nombres, apellidos, key]] of people.entries())
      users.push(await tx.usuario.create({ data: { nombres, apellidos, correo: key + "@utp.edu.pe", sedeId: campuses[i % 2].id, contrasenaHash: hash } }));
    const products = [];
    for (const [i, [titulo, descripcion, category]] of catalog.entries()) {
      const owner = users[Math.floor(i / 4)];
      products.push(await tx.producto.create({ data: {
        titulo, descripcion, usuarioId: owner.id, sedeId: owner.sedeId, categoriaId: categories[category].id,
        estado: [0,1,2,4,5,8].includes(i) ? "RESERVADO" : "DISPONIBLE",
        imagenes: { create: [{ url: photos[i], orden: 1 }] }
      } }));
    }
    // Cada intercambio vincula productos de propietarios diferentes.
    const pairs = [[0,4],[1,5],[2,8],[6,12],[7,16],[9,20],[10,17],[11,21]];
    for (const [i, [targetIndex, offerIndex]] of pairs.entries()) {
      const target = products[targetIndex], offer = products[offerIndex];
      const request = await tx.solicitudIntercambio.create({ data: {
        usuarioSolicitanteId: offer.usuarioId, productoSolicitadoId: target.id, productoOfrecidoId: offer.id,
        estado: i < 3 ? "ACEPTADA" : "PENDIENTE"
      } });
      if (i >= 3) continue;
      const exchange = await tx.intercambio.create({ data: {
        solicitudIntercambioId: request.id, propietarioId: target.usuarioId, solicitanteId: offer.usuarioId,
        sedePropietarioId: target.sedeId, sedeSolicitanteId: offer.sedeId, estado: "ACTIVO"
      } });
      const chat = await tx.conversacion.create({ data: { intercambioId: exchange.id } });
      const messages = [
        [offer.usuarioId, "Hola, gracias por aceptar el intercambio."],
        [target.usuarioId, "¡Hola! Tengo el artículo listo. ¿Cuándo puedes acercarte?"],
        [offer.usuarioId, "Mañana después de clases me queda bien."],
        [target.usuarioId, "Perfecto, podemos coordinar en la entrada de la biblioteca."],
        [offer.usuarioId, "De acuerdo, te escribo cuando llegue."]
      ];
      for (const [j, [autorId, contenido]] of messages.entries())
        await tx.mensaje.create({ data: { conversacionId: chat.id, autorId, contenido, creadoEn: new Date(Date.now() - (5-j)*60000) } });
    }
    return { usuarios: await tx.usuario.count(), productos: await tx.producto.count(), solicitudes: await tx.solicitudIntercambio.count(), intercambios: await tx.intercambio.count(), mensajes: await tx.mensaje.count() };
  }, { timeout: 120000 });
  console.log(JSON.stringify({ ok: true, ...counts }, null, 2));
}
main().catch(error => { console.error("No se pudieron preparar los datos:", error); process.exitCode = 1; }).finally(() => db.$disconnect());
