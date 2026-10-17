import { z } from "zod";
import { MetricsModel } from "../models/metrics.model.js";

const monthsSchema = z.coerce.number().int().min(1).max(24).default(6);

const toSeries = (values, months) => {
  const result = [];
  const cursor = new Date();
  cursor.setUTCDate(1);
  cursor.setUTCHours(0, 0, 0, 0);
  cursor.setUTCMonth(cursor.getUTCMonth() - (months - 1));

  for (let index = 0; index < months; index += 1) {
    const key = cursor.toISOString().slice(0, 7);
    result.push({ periodo: key, total: values[key] ?? 0 });
    cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }

  return result;
};

export const MetricsController = {
  async publications(req, res, next) {
    try {
      const months = monthsSchema.parse(req.query.meses ?? 6);
      res.json(toSeries(await MetricsModel.publicationsSeries(months), months));
    } catch (error) {
      next(error);
    }
  },

  async finalizedExchanges(req, res, next) {
    try {
      const months = monthsSchema.parse(req.query.meses ?? 6);
      res.json(toSeries(await MetricsModel.finalizedExchangesSeries(months), months));
    } catch (error) {
      next(error);
    }
  }
};
