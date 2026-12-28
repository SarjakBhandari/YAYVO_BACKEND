import { Request, Response, NextFunction } from "express";
import { RetailerService } from "../services/retailer.service";
import { CreateRetailerDto, UpdateRetailerDto } from "../dtos/retailer.dtos";
import { getRouteParam } from "../utils/request.util";
import { uploadImageToSupabase } from "../services/supabaseStorage.service";

const service = new RetailerService();

export async function createRetailer(req: Request, res: Response, next: NextFunction) {
  try {
    const input = CreateRetailerDto.parse(req.body);
    const retailer = await service.create(input);
    res.status(201).json(retailer);
  } catch (err) {
    next(err);
  }
}

export async function getRetailers(_req: Request, res: Response, next: NextFunction) {
  try {
    const retailers = await service.getAll();
    res.json(retailers);
  } catch (err) {
    next(err);
  }
}

export async function getRetailerById(req: Request, res: Response, next: NextFunction) {
  try {
    const retailer = await service.getById(getRouteParam(req, "id"));
    res.json(retailer);
  } catch (err) {
    next(err);
  }
}

export async function getRetailerByAuthId(req: Request, res: Response, next: NextFunction) {
  try {
    const retailer = await service.getByAuthId(getRouteParam(req, "authId"));
    res.json(retailer);
  } catch (err) {
    next(err);
  }
}

export async function getRetailerByUsername(req: Request, res: Response, next: NextFunction) {
  try {
    const retailer = await service.getByUsername(getRouteParam(req, "username"));
    res.json(retailer);
  } catch (err) {
    next(err);
  }
}

export async function updateRetailer(req: Request, res: Response, next: NextFunction) {
  try {
    const input = UpdateRetailerDto.parse(req.body);
    const retailer = await service.update(getRouteParam(req, "id"), input);
    res.json(retailer);
  } catch (err) {
    next(err);
  }
}



export async function updateRetailerProfilePicture(req: Request, res: Response, next: NextFunction) {
  try {
    const authId = getRouteParam(req, "id");
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded" });
    }

    await service.getByAuthId(authId);
    const filePath = req.file.buffer
      ? `/uploads/supabase/${(await uploadImageToSupabase(req.file, "retailer-profile")).objectName}`
      : `/uploads/profilepicture/${req.file.filename}`;
    const updated = await service.updateProfilePicture(authId, filePath);

    res.json({ success: true, data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteRetailer(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await service.delete(getRouteParam(req, "id"));
    res.json(result);
  } catch (err) {
    next(err);
  }
}
