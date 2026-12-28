import { HttpError } from "../errors/http.error";

type UploadFile = {
  buffer: Buffer;
  originalname: string;
  mimetype: string;
};

let cachedAccessToken: { value: string; expiresAt: number } | undefined;

export function getDriveFileId(filePath?: string) {
  return filePath?.match(/^\/uploads\/drive\/([^/]+)$/)?.[1];
}

function base64Url(bytes: Uint8Array) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}

function encodeJson(value: unknown) {
  return base64Url(new TextEncoder().encode(JSON.stringify(value)));
}

function requiredEnv(name: string) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

function decodePrivateKey(privateKey: string) {
  const normalized = privateKey
    .trim()
    .replace(/\\n/g, "\n")
    .replace(/^(['"])([\s\S]*)\1$/, "$2");
  const pemBody = normalized.match(
    /-----BEGIN PRIVATE KEY-----([\s\S]*?)-----END PRIVATE KEY-----/,
  )?.[1];
  const encoded = (pemBody ?? normalized).replace(/\s/g, "");

  if (!/^[A-Za-z0-9+/]+={0,2}$/.test(encoded) || (encoded.includes("=") && encoded.length % 4 !== 0)) {
    throw new Error("GOOGLE_PRIVATE_KEY must contain a valid PKCS#8 PEM private key");
  }

  const remainder = encoded.length % 4;
  if (remainder === 1) {
    throw new Error("GOOGLE_PRIVATE_KEY must contain a valid PKCS#8 PEM private key");
  }

  try {
    const bytes = atob(encoded + "=".repeat((4 - remainder) % 4));
    return Uint8Array.from(bytes, (char) => char.charCodeAt(0));
  } catch {
    throw new Error("GOOGLE_PRIVATE_KEY must contain a valid PKCS#8 PEM private key");
  }
}

async function getAccessToken() {
  if (cachedAccessToken && cachedAccessToken.expiresAt > Date.now() + 60_000) {
    return cachedAccessToken.value;
  }

  const email = requiredEnv("GOOGLE_SERVICE_ACCOUNT_EMAIL");
  const privateKey = requiredEnv("GOOGLE_PRIVATE_KEY");
  const issuedAt = Math.floor(Date.now() / 1000);
  const header = encodeJson({ alg: "RS256", typ: "JWT" });
  const claims = encodeJson({
    iss: email,
    scope: "https://www.googleapis.com/auth/drive",
    aud: "https://oauth2.googleapis.com/token",
    iat: issuedAt,
    exp: issuedAt + 3600,
  });
  const unsignedToken = `${header}.${claims}`;
  const keyBytes = decodePrivateKey(privateKey);
  const key = await crypto.subtle.importKey(
    "pkcs8",
    keyBytes,
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = new Uint8Array(
    await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsignedToken)),
  );
  const assertion = `${unsignedToken}.${base64Url(signature)}`;

  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  if (!response.ok) {
    throw new Error(`Google OAuth token request failed (${response.status}): ${await response.text()}`);
  }
  const token = (await response.json()) as { access_token: string; expires_in: number };
  cachedAccessToken = {
    value: token.access_token,
    expiresAt: Date.now() + token.expires_in * 1000,
  };
  return token.access_token;
}

async function driveRequest(url: string, init?: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${await getAccessToken()}`,
      ...init?.headers,
    },
  });
  if (!response.ok) {
    throw new Error(`Google Drive request failed (${response.status}): ${await response.text()}`);
  }
  return response;
}

export async function uploadToGoogleDrive(file: UploadFile, name: string) {
  const boundary = `yayvo-${crypto.randomUUID()}`;
  const metadata = JSON.stringify({
    name,
    parents: [requiredEnv("GOOGLE_DRIVE_FOLDER_ID")],
  });
  const body = new Blob([
    `--${boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${metadata}\r\n`,
    `--${boundary}\r\nContent-Type: ${file.mimetype || "application/octet-stream"}\r\n\r\n`,
    new Uint8Array(file.buffer),
    `\r\n--${boundary}--`,
  ]);
  const response = await driveRequest(
    "https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id&supportsAllDrives=true",
    {
      method: "POST",
      headers: { "Content-Type": `multipart/related; boundary=${boundary}` },
      body,
    },
  );
  return (await response.json()) as { id: string };
}

export async function uploadImageToGoogleDrive(file: UploadFile, name: string) {
  return uploadToGoogleDrive(file, `${crypto.randomUUID()}-${name}`);
}

export async function downloadFromGoogleDrive(fileId: string) {
  try {
    return await driveRequest(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media&supportsAllDrives=true`,
    );
  } catch (error) {
    if (error instanceof Error && error.message.includes("(404)")) {
      throw new HttpError(404, "Upload not found");
    }
    throw error;
  }
}

export async function deleteFromGoogleDrive(fileId: string) {
  await driveRequest(
    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?supportsAllDrives=true`,
    { method: "DELETE" },
  );
}
