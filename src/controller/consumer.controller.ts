import { Request, Response, NextFunction } from "express";
import { ConsumerService } from "../services/consumer.service";
import { CreateConsumerDto, UpdateConsumerDto } from "../dtos/consumer.dtos";
import { QueryParams } from "../types/query.type";
import { getRouteParam } from "../utils/request.util";
import { uploadImageToSupabase } from "../services/supabaseStorage.service";

const service = new ConsumerService();

export async function createConsumer(req: Request, res: Response, next: NextFunction) {
  try {
    const input = CreateConsumerDto.parse(req.body);
    const consumer = await service.create(input);
    res.status(201).json(consumer);
  } catch (err) {
    next(err);
  }
}

export async function getConsumers(_req: Request, res: Response, next: NextFunction) {
  try {
    const consumers = await service.getAll();
    res.json(consumers);
  } catch (err) {
    next(err);
  }
}

export async function getConsumerById(req: Request, res: Response, next: NextFunction) {
  try {
    const consumer = await service.getById(getRouteParam(req, "id"));
    res.json(consumer);
  } catch (err) {
    next(err);
  }
}

export async function getConsumerByUsername(req: Request, res: Response, next: NextFunction) {
  try {
    const consumer = await service.getByUsername(getRouteParam(req, "username"));
    res.json(consumer);
  } catch (err) {
    next(err);
  }
}

export async function updateConsumer(req: Request, res: Response, next: NextFunction) {
  try {
    const input = UpdateConsumerDto.parse(req.body);
    const consumer = await service.update(getRouteParam(req, "id"), input);
    res.json(consumer);
  } catch (err) {
    next(err);
  }
}

export async function deleteConsumer(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.delete(getRouteParam(req, "id"));
    res.json(result);
  } catch (err) {
    next(err);
  }
}
export async function updateConsumerProfilePicture(req: Request, res: Response, next: NextFunction) {
  try {
    const authId = getRouteParam(req, "id"); // consumer id or authId from route
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    await service.getByAuthId(authId);
    const filePath = req.file.buffer
      ? `/uploads/supabase/${(await uploadImageToSupabase(req.file, "consumer-profile")).objectName}`
      : `/uploads/profilepicture/${req.file.filename}`;

    const updated = await service.updateProfilePicture(authId, filePath);

    res.json({ success: true, data: updated });
  } catch (err: any) {
    next(err);
  }
}


export async function getConsumerWithAuthIdController(req: Request, res: Response) {
  try {
    const authId = getRouteParam(req, "authId");
    const consumer = await service.getByAuthId(authId);
    res.json({ success: true, data: consumer });
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message });
  }}

  export async function getAllConsumers(req: Request, res: Response, next: NextFunction) {
        try {
            const { page, size }: QueryParams = req.query;
            const search = typeof req.query.search === "string" ? req.query.search : undefined;
            const { users, pagination } = await service.getAllConsumers(
                page,size, search
            );
            return res.status(200).json(
                { success: true, data: users, pagination: pagination, message: "All Users Retrieved" }
            );
        } catch (error: Error | any) {
            return res.status(error.statusCode ?? 500).json(
                { success: false, message: error.message || "Internal Server Error" }
            );
        }
    }

