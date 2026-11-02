import { AppError } from "./app-error";

export function requireServerEnv(name: string) {
  const value = process.env[name];

  if (!value) {
    throw new AppError(
      503,
      "SERVICE_NOT_CONFIGURED",
      `Missing required environment variable: ${name}`,
    );
  }

  return value;
}
