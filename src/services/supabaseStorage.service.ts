import { HttpError } from "../errors/http.error";

type UploadFile = {
  buffer: Uint8Array;
  originalname: string;
  mimetype: string;
};

type UploadCategory = "consumer-profile" | "retailer-profile" | "product" | "review";

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function storageConfig() {
  const projectUrl = new URL(requiredEnv("SUPABASE_URL"));
  if (projectUrl.protocol !== "https:" || projectUrl.pathname !== "/" || projectUrl.search || projectUrl.hash) {
    throw new Error("SUPABASE_URL must be an HTTPS project URL");
  }

  return {
    projectUrl: projectUrl.origin,
    bucket: requiredEnv("SUPABASE_STORAGE_BUCKET"),
    serviceRoleKey: requiredEnv("SUPABASE_SERVICE_ROLE_KEY"),
  };
}

function validateObjectName(objectName: string) {
  if (!/^[a-z0-9][a-z0-9._-]{0,254}$/i.test(objectName)) {
    throw new HttpError(400, "Invalid storage object name");
  }
}

function objectUrl(projectUrl: string, bucket: string, objectName: string) {
  validateObjectName(objectName);
  return `${projectUrl}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(objectName)}`;
}

function storageHeaders(apiKey: string) {
  const headers: Record<string, string> = { apikey: apiKey };
  if (!apiKey.startsWith("sb_secret_")) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  return headers;
}

export function getSupabaseObjectName(filePath?: string) {
  return filePath?.match(/^\/uploads\/supabase\/([a-z0-9][a-z0-9._-]{0,254})$/i)?.[1];
}

export async function uploadImageToSupabase(file: UploadFile, category: UploadCategory) {
  const { projectUrl, bucket, serviceRoleKey } = storageConfig();
  const { compressImageToWebp } = await import("./image-compressor.worker");
  const image = await compressImageToWebp(file.buffer, file.mimetype);
  const objectName = `${category}-${crypto.randomUUID()}.webp`;
  const response = await fetch(objectUrl(projectUrl, bucket, objectName), {
    method: "POST",
    headers: {
      ...storageHeaders(serviceRoleKey),
      "Content-Type": "image/webp",
    },
    body: image,
  });

  if (!response.ok) {
    throw new Error(`Supabase Storage upload failed (${response.status}): ${await response.text()}`);
  }

  return { objectName };
}

export async function downloadFromSupabase(objectName: string) {
  const { projectUrl, bucket, serviceRoleKey } = storageConfig();
  const response = await fetch(
    `${projectUrl}/storage/v1/object/authenticated/${encodeURIComponent(bucket)}/${encodeURIComponent(objectName)}`,
    {
      headers: storageHeaders(serviceRoleKey),
    },
  );

  if (response.status === 404) throw new HttpError(404, "Upload not found");
  if (!response.ok) {
    throw new Error(`Supabase Storage read failed (${response.status}): ${await response.text()}`);
  }
  return response;
}

export async function deleteFromSupabase(objectName: string) {
  validateObjectName(objectName);
  const { projectUrl, bucket, serviceRoleKey } = storageConfig();
  const response = await fetch(
    `${projectUrl}/storage/v1/object/${encodeURIComponent(bucket)}`,
    {
      method: "DELETE",
      headers: {
        ...storageHeaders(serviceRoleKey),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ prefixes: [objectName] }),
    },
  );

  if (!response.ok) {
    throw new Error(`Supabase Storage delete failed (${response.status}): ${await response.text()}`);
  }
}
