import { Router } from "express";
import { prisma } from "../config/prisma.js";
import { AuthController } from "../controllers/auth.controller.js";
import { CatalogController } from "../controllers/catalog.controller.js";
import { ProductController } from "../controllers/product.controller.js";
import { ExchangeController } from "../controllers/exchange.controller.js";
import { ChatController } from "../controllers/chat.controller.js";
import { MetricsController } from "../controllers/metrics.controller.js";
import { ImageController } from "../controllers/image.controller.js";
import { uploadImage } from "../middlewares/image-upload.middleware.js";
import { optionalAuth, requireAuth, requireRole } from "../middlewares/auth.middleware.js";

export const apiRouter = Router();

apiRouter.get("/health", async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const memory = process.memoryUsage();

    res.json({
      status: "ok",
      database: "ok",
      uptimeSeconds: Math.floor(process.uptime()),
      memory: {
        rssMb: Math.round(memory.rss / 1024 / 1024),
        heapUsedMb: Math.round(memory.heapUsed / 1024 / 1024)
      },
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    next(error);
  }
});

apiRouter.post("/auth/register", AuthController.register);
apiRouter.post("/auth/login", AuthController.login);
apiRouter.get("/auth/me", requireAuth, AuthController.me);
apiRouter.patch("/auth/me", requireAuth, AuthController.updateMe);

apiRouter.get("/sedes", CatalogController.listCampuses);
apiRouter.get("/sedes/:id", CatalogController.getCampus);
apiRouter.post("/sedes", requireAuth, requireRole("ADMINISTRADOR"), CatalogController.createCampus);
apiRouter.patch("/sedes/:id", requireAuth, requireRole("ADMINISTRADOR"), CatalogController.updateCampus);

apiRouter.get("/categorias", CatalogController.listCategories);
apiRouter.get("/categorias/:id", CatalogController.getCategory);
apiRouter.post("/categorias", requireAuth, requireRole("ADMINISTRADOR"), CatalogController.createCategory);
apiRouter.patch("/categorias/:id", requireAuth, requireRole("ADMINISTRADOR"), CatalogController.updateCategory);

apiRouter.get("/usuarios", requireAuth, requireRole("ADMINISTRADOR"), CatalogController.listUsers);
apiRouter.patch("/usuarios/:id", requireAuth, CatalogController.updateUser);
apiRouter.patch("/usuarios/:id/estado", requireAuth, requireRole("ADMINISTRADOR"), CatalogController.updateUserStatus);

// AUTH: Public catalogue with JWT-aware ownership checks for hidden products.
apiRouter.post("/imagenes", requireAuth, uploadImage, ImageController.upload);
apiRouter.get("/imagenes/:filename", ImageController.get);

apiRouter.get("/productos", optionalAuth, ProductController.list);
apiRouter.get("/productos/:id", optionalAuth, ProductController.get);
apiRouter.post("/productos", requireAuth, ProductController.create);
apiRouter.put("/productos/:id", requireAuth, ProductController.update);
apiRouter.patch("/productos/:id/ocultar", requireAuth, ProductController.hide);
apiRouter.patch("/productos/:id/mostrar", requireAuth, ProductController.show);

apiRouter.get("/solicitudes", requireAuth, ExchangeController.listMine);
// RN-03: Consulta del límite de propuestas antes del envío.
apiRouter.get("/solicitudes/cupo", requireAuth, ExchangeController.pendingRequestCapacity);
apiRouter.get("/solicitudes/:id", requireAuth, ExchangeController.getRequest);
apiRouter.post("/solicitudes", requireAuth, ExchangeController.createRequest);
apiRouter.patch("/solicitudes/:id/estado", requireAuth, ExchangeController.updateRequestStatus);

apiRouter.patch("/intercambios/:id/cancelar", requireAuth, ExchangeController.cancelExchange);
apiRouter.patch("/intercambios/:id/confirmar", requireAuth, ExchangeController.confirmExchange);

apiRouter.get("/conversaciones/:id", requireAuth, ChatController.getConversation);

apiRouter.get("/metricas/publicaciones", requireAuth, requireRole("ADMINISTRADOR"), MetricsController.publications);
apiRouter.get(
  "/metricas/intercambios-finalizados",
  requireAuth,
  requireRole("ADMINISTRADOR"),
  MetricsController.finalizedExchanges
);
