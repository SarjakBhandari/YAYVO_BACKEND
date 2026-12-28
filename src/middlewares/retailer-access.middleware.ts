import { Request, Response, NextFunction, RequestHandler } from "express";
import { HttpError } from "../errors/http.error";
import { RetailerService } from "../services/retailer.service";

type RetailerLookup = "id" | "authId" | "username";

const service = new RetailerService();

export function retailerOwnerOrAdminMiddleware(lookup: RetailerLookup): RequestHandler {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      if (!req.user) throw new HttpError(401, "Unauthorized");
      if (req.user.role === "admin") return next();
      if (req.user.role !== "retailer") throw new HttpError(403, "Forbidden");

      const retailer = lookup === "id"
        ? await service.getById(req.params.id)
        : lookup === "authId"
          ? await service.getByAuthId(req.params.authId ?? req.params.id)
          : await service.getByUsername(req.params.username);

      if (String(retailer.authId) !== req.user.id) {
        throw new HttpError(403, "Forbidden");
      }

      return next();
    } catch (error) {
      return next(error);
    }
  };
}
