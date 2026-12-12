import { ZodError } from "zod";
import { AppError, ValidationError } from "./errors";

export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json();
  } catch {
    throw new ValidationError("JSON inválido");
  }
}

export function apiError(error: unknown): Response {
  if (error instanceof ZodError) {
    return Response.json(
      { error: "Datos inválidos", issues: error.issues },
      { status: 400 },
    );
  }

  if (error instanceof AppError) {
    return Response.json({ error: error.message }, { status: error.status });
  }

  console.error(error);
  return Response.json({ error: "Error inesperado" }, { status: 500 });
}
