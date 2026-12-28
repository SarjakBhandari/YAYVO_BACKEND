import { Request, Response, NextFunction, RequestHandler } from "express";
import { ConsumerService } from "../services/consumer.service";
import { HttpError } from "../errors/http.error";

type ConsumerLookup = "id" | "authId" | "username";

const service = new ConsumerService();

export function consumerOwnerOrAdminMiddleware(lookup: ConsumerLookup): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new HttpError(401, "Unauthorized");
      if (req.user.role === "admin") return next();
      if (req.user.role !== "consumer") throw new HttpError(403, "Forbidden");

      const consumer = lookup === "id"
        ? await service.getById(req.params.id)
        : lookup === "authId"
          ? await service.getByAuthId(req.params.authId ?? req.params.id)
          : await service.getByUsername(req.params.username);

      if (String(consumer.authId) !== req.user.id) {
        throw new HttpError(403, "Forbidden");
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
