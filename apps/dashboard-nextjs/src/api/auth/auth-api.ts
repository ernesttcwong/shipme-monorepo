import { login, logout } from "@/svc/auth-svc";
import { AppError, errorResponse } from "@/utils/common/app-error";

export async function loginApi(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => {
      throw new AppError(
        400,
        "INVALID_JSON",
        "The request body must be valid JSON.",
      );
    });

    if (!isLoginBody(body)) {
      throw new AppError(
        400,
        "INVALID_LOGIN_REQUEST",
        "Email, password, and login mode are required.",
      );
    }

    const user = await login({
      email: body.email.trim().toLowerCase(),
      password: body.password,
      mode: body.mode,
    });

    return Response.json({ data: { user } });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function logoutApi() {
  try {
    await logout();
    return new Response(null, { status: 204 });
  } catch (error) {
    return errorResponse(error);
  }
}

function isLoginBody(
  body: unknown,
): body is { email: string; password: string; mode: "admin" | "customer" } {
  if (!body || typeof body !== "object") {
    return false;
  }

  const value = body as Record<string, unknown>;
  return (
    typeof value.email === "string" &&
    value.email.includes("@") &&
    typeof value.password === "string" &&
    value.password.length >= 6 &&
    (value.mode === "admin" || value.mode === "customer")
  );
}
