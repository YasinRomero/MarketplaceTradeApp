/**
 * INTIDO - seed mínimo de la rúbrica APF3 (Android / Expo Go).
 * - Cámara y permisos se prueban en el dispositivo, no en el seed.
 * - Notificaciones se prueban creando una solicitud/mandando un mensaje real.
 * - Errores, logging y UX se evidencian con pruebas manuales.
 *
 * 2 usuarios, 4 productos, 1 solicitud aceptada, 1 intercambio y 1 chat.
 * Idempotente: NO elimina ni sobrescribe registros existentes.
 * Usar exclusivamente con una BD desechable, nunca con la VM de Azure.
 */
import bcrypt from "bcryptjs";
import { PrismaClient } from "@prisma/client";

const db = new PrismaClient();
const PREFIX = "[APF3]";
const USERS = [
  { key: "ana", correo: "ana@utp.edu.pe", nombres: "Ana", apellidos: "Demo", sede: "Lima Centro" },
  { key: "luis", correo: "luis@utp.edu.pe", nombres: "Luis", apellidos: "Demo", sede: "Lima Norte" }
];

// Pexels: URL directas de fotografías gratuitas, sin dependencia de /app/bucket.
// Fuentes y licencia: docs/APF3_MOBILE.md
const PHOTOS = Object.freeze({
  book: "https://images.pexels.com/photos/17135528/pexels-photo-17135528/free-photo-of-open-book-on-table.jpeg?auto=compress&w=800",
  backpack: "https://images.pexels.com/photos/2905238/pexels-photo-2905238.jpeg?auto=compress&w=800",
  study: "https://images.pexels.com/photos/3747281/pexels-photo-3747281.jpeg?auto=compress&w=800",
  notebook: "https://images.pexels.com/photos/7718850/pexels-photo-7718850.jpeg?auto=compress&w=800"
});

const PRODUCTS = [
  { key: "book", owner: "ana", category: "Libros", state: "DISPONIBLE", title: "Libro universitario", photo: PHOTOS.book },
  { key: "backpack", owner: "luis", category: "Accesorios", state: "DISPONIBLE", title: "Mochila universitaria", photo: PHOTOS.backpack },
  { key: "chatBook", owner: "ana", category: "Libros", state: "RESERVADO", title: "Libro para chat de prueba", photo: PHOTOS.study },
  { key: "chatNotebook", owner: "luis", category: "Accesorios", state: "RESERVADO", title: "Cuaderno para chat de prueba", photo: PHOTOS.notebook }
];

// Repara únicamente los textos APF3 creados con la antigua codificación
// incorrecta. No modifica contraseñas, imágenes, solicitudes ni mensajes.
const LEGACY_ENCODING = [
  ["\u00c3\u00a1", "á"],
  ["\u00c3\u00a9", "é"],
  ["\u00c3\u00ad", "í"],
  ["\u00c3\u00b3", "ó"],
  ["\u00c3\u00ba", "ú"],
  ["\u00c3\u00b1", "ñ"]
];
function repairLegacyText(value) {
  if (typeof value !== "string") return value;
  return LEGACY_ENCODING.reduce((text, [incorrect, correct]) => text.split(incorrect).join(correct), value);
}


function getPassword() {
  if (process.env.INTIDO_DEMO_SEED !== "YES") {
    throw new Error("Seed no autorizado: establece INTIDO_DEMO_SEED=YES.");
  }
  const password = process.env.INTIDO_DEMO_PASSWORD;
  if (!password || password.length < 8) {
    throw new Error("Establece INTIDO_DEMO_PASSWORD con 8 caracteres o más.");
  }
  return password;
}

async function ensureUser(item, campusId, hash) {
  const existing = await db.usuario.findUnique({ where: { correo: item.correo } });
  if (existing) {
    console.info("[APF3] Cuenta existente, conservada: " + item.correo);
    return existing;
  }
  return db.usuario.create({
    data: {
      correo: item.correo,
      nombres: item.nombres,
      apellidos: item.apellidos,
      sedeId: campusId,
      contrasenaHash: hash,
      rol: "USUARIO",
      estaActivo: true
    }
  });
}

async function ensureProduct(item, users, categories) {
  const title = PREFIX + " " + item.title;
  const owner = users[item.owner];
  const existing = await db.producto.findFirst({
    where: { usuarioId: owner.id, titulo: title },
    orderBy: { id: "asc" }
  });
  if (existing) {
    const repairedDescription = repairLegacyText(existing.descripcion);
    if (repairedDescription !== existing.descripcion) {
      await db.producto.update({
        where: { id: existing.id },
        data: { descripcion: repairedDescription }
      });
    }
    await db.productoAtributo.updateMany({
      where: { productoId: existing.id, nombre: "Uso", valor: "Demostraci\u00c3\u00b3n APF3" },
      data: { valor: "Demostración APF3" }
    });
    console.info("[APF3] Producto existente, conservado: " + existing.id);
    return existing;
  }
  return db.producto.create({
    data: {
      usuarioId: owner.id,
      sedeId: owner.sedeId,
      categoriaId: categories[item.category].id,
      titulo: title,
      descripcion: "Artículo ficticio para demostración académica APF3. " + item.title + ". Fotografía ilustrativa.",
      estado: item.state,
      estaVisible: true,
      soloMismaCategoria: false,
      imagenes: { create: [{ url: item.photo, orden: 1 }] },
      atributos: { create: [{ nombre: "Uso", valor: "Demostración APF3" }] }
    }
  });
}

async function ensureChat(users, products) {
  const owner = users.ana, asker = users.luis;
  const target = products.chatBook, offer = products.chatNotebook;
  let request = await db.solicitudIntercambio.findFirst({
    where: {
      usuarioSolicitanteId: asker.id,
      productoSolicitadoId: target.id,
      productoOfrecidoId: offer.id
    },
    orderBy: { id: "asc" }
  });
  if (!request) {
    request = await db.solicitudIntercambio.create({
      data: {
        usuarioSolicitanteId: asker.id,
        productoSolicitadoId: target.id,
        productoOfrecidoId: offer.id,
        estado: "ACEPTADA",
        prioridad: "NORMAL"
      }
    });
  }
  let exchange = await db.intercambio.findUnique({
    where: { solicitudIntercambioId: request.id }
  });
  if (!exchange) {
    exchange = await db.intercambio.create({
      data: {
        solicitudIntercambioId: request.id,
        propietarioId: owner.id,
        solicitanteId: asker.id,
        sedePropietarioId: owner.sedeId,
        sedeSolicitanteId: asker.sedeId,
        estado: "ACTIVO"
      }
    });
  }
  const conversation = await db.conversacion.upsert({
    where: { intercambioId: exchange.id },
    update: {},
    create: { intercambioId: exchange.id }
  });
  return { request, exchange, conversation };
}

async function main() {
  const password = getPassword();
  const campuses = {};
  for (const name of ["Lima Centro", "Lima Norte"]) {
    const campus = await db.sede.upsert({
      where: { nombre: name },
      update: {},
      create: { nombre: name, direccion: "Lima, Perú", estaActivo: true }
    });
    const repairedAddress = repairLegacyText(campus.direccion);
    campuses[name] = repairedAddress !== campus.direccion
      ? await db.sede.update({ where: { id: campus.id }, data: { direccion: repairedAddress } })
      : campus;
  }
  const categories = {};
  for (const [name, description] of [
    ["Libros", "Libros y material académico"],
    ["Accesorios", "Mochilas y útiles personales"],
    ["Electrónica", "Electrónica: tres fotografías requeridas"]
  ]) {
    // Reutilizar la categoría ya creada con nombre corrupto, sin duplicarla.
    if (name === "Electrónica") {
      const oldCategory = await db.categoria.findUnique({ where: { nombre: "Electr\u00c3\u00b3nica" } });
      const correctCategory = await db.categoria.findUnique({ where: { nombre: name } });
      if (oldCategory && !correctCategory) {
        await db.categoria.update({ where: { id: oldCategory.id }, data: { nombre: name } });
      }
    }
    const category = await db.categoria.upsert({
      where: { nombre: name },
      update: {},
      create: { nombre: name, descripcion: description, estaActivo: true }
    });
    const repairedDescription = repairLegacyText(category.descripcion);
    categories[name] = repairedDescription !== category.descripcion
      ? await db.categoria.update({ where: { id: category.id }, data: { descripcion: repairedDescription } })
      : category;
  }
  const hash = await bcrypt.hash(password, 12);
  const users = {};
  for (const item of USERS) {
    users[item.key] = await ensureUser(item, campuses[item.sede].id, hash);
  }
  const products = {};
  for (const item of PRODUCTS) {
    products[item.key] = await ensureProduct(item, users, categories);
  }
  const chat = await ensureChat(users, products);
  // Sin contraseñas en logs; seed no simula mensajes ni notificaciones.
  console.log(JSON.stringify({
    ok: true,
    tipo: "APF3",
    cuentas: USERS.map((item) => item.correo),
    productos: Object.fromEntries(PRODUCTS.map((item) => [item.key, products[item.key].id])),
    chat: {
      solicitudId: chat.request.id,
      intercambioId: chat.exchange.id,
      conversacionId: chat.conversation.id
    },
    instrucciones: "Probar cámara en Expo Go, solicitud nueva Luis -> Ana, aceptación Ana -> Luis y mensajes reales en el chat."
  }, null, 2));
}

main()
  .catch((error) => {
    console.error("[APF3] No se pudieron preparar los datos:", error);
    process.exitCode = 1;
  })
  .finally(async () => { await db.$disconnect(); });

