import { prisma } from "../config/prisma.js";

const monthKey = (date) => date.toISOString().slice(0, 7);

export const MetricsModel = {
  async publicationsSeries(months = 6) {
    const since = new Date();
    since.setUTCMonth(since.getUTCMonth() - (months - 1));
    since.setUTCDate(1);
    since.setUTCHours(0, 0, 0, 0);

    const rows = await prisma.producto.findMany({
      where: { creadoEn: { gte: since } },
      select: { creadoEn: true }
    });

    return rows.reduce((acc, row) => {
      const key = monthKey(row.creadoEn);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});
  },

  async finalizedExchangesSeries(months = 6) {
    const since = new Date();
    since.setUTCMonth(since.getUTCMonth() - (months - 1));
    since.setUTCDate(1);
    since.setUTCHours(0, 0, 0, 0);

    const rows = await prisma.intercambio.findMany({
      where: {
        estado: "FINALIZADO",
        finalizadoEn: { gte: since }
      },
      select: { finalizadoEn: true }
    });

    return rows.reduce((acc, row) => {
      const key = monthKey(row.finalizadoEn);
      acc[key] = (acc[key] ?? 0) + 1;
      return acc;
    }, {});
  }
};
