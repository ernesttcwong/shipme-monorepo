import { randomBytes } from "node:crypto";

export function mintId(prefix: string) {
  return `${prefix}${randomBytes(10).toString("hex")}`;
}
