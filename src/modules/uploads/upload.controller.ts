import type { Request, Response } from "express";
import { sendResponse } from "../../utils/apiResponse";
import { AppError } from "../../utils/appError";
import { uploadImageToImgBB } from "./upload.service";

export async function uploadImageController(
  req: Request,
  res: Response
): Promise<Response> {
  if (!req.file) {
    throw new AppError(400, "Image file is required");
  }

  const uploaded = await uploadImageToImgBB(
    req.file.buffer,
    req.file.originalname
  );

  return sendResponse(res, 201, "Image uploaded successfully", uploaded);
}
