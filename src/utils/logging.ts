export function safeErrorMessage(error: unknown) {
  const message = error instanceof Error
    ? `${error.name}: ${error.message}`
    : "Unknown error";

  return message
    .replace(/(mongodb(?:\+srv)?:\/\/)[^@\s]+@/gi, "$1[redacted]@")
    .replace(/-----BEGIN PRIVATE KEY-----[\s\S]*?-----END PRIVATE KEY-----/g, "[redacted private key]")
    .replace(/Bearer\s+\S+/gi, "Bearer [redacted]");
}
