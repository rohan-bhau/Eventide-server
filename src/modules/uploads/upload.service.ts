import { env } from "../../config/env";
import { AppError } from "../../utils/appError";

interface ImgBBResponse {
  success: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
  };
}

export async function uploadImageToImgBB(
  fileBuffer: Buffer,
  fileName: string
): Promise<{ url: string }> {
  const formData = new FormData();
  formData.append("image", fileBuffer.toString("base64"));
  formData.append("name", fileName.replace(/\.[^.]+$/, "").slice(0, 60));

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${encodeURIComponent(env.IMGBB_API_KEY)}`,
    {
      method: "POST",
      body: formData,
    }
  );

  const payload = (await response.json()) as ImgBBResponse;

  if (!response.ok || !payload.success || !payload.data?.display_url) {
    throw new AppError(
      502,
      payload.error?.message || "Failed to upload image to image host"
    );
  }

  return { url: payload.data.display_url };
}
