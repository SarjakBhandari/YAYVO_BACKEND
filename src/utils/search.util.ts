import { HttpError } from "../errors/http.error";

export function literalSearchRegex(value: string) {
  const search = value.trim();
  if (search.length > 100) throw new HttpError(400, "Search text is too long");
  const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return new RegExp(escaped, "i");
}
