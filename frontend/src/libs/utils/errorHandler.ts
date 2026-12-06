import axios from "axios";

export interface AppError extends Error {
  status: number;
  code?: string;
  isNetworkError?: boolean;
  isServiceUnavailable?: boolean;
  isServerError?: boolean;
  response?: any;
  original?: unknown;
}

const extractDetailString = (detail: unknown): string | null => {
  if (typeof detail === "string" && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0 && typeof detail[0]?.msg === "string") {
    return detail[0].msg;
  }
  return null;
};

export const errorHandler = (error: any): AppError => {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const data = error.response?.data as any;
    const backendCode = typeof data?.code === "string" ? data.code : undefined;

    if (!error.response || error.code === "ECONNABORTED") {
      const err = new Error(
        "No se pudo conectar con el servidor. Verifica tu conexión e intenta nuevamente."
      ) as AppError;
      err.status = 503;
      err.code = "NETWORK_ERROR";
      err.isNetworkError = true;
      err.isServiceUnavailable = true;
      return err;
    }

    if (status === 503 || backendCode === "DATABASE_UNAVAILABLE") {
      const err = new Error(
        "El servicio no está disponible temporalmente. Por favor, intenta nuevamente en unos momentos."
      ) as AppError;
      err.status = 503;
      err.code = backendCode || "SERVICE_UNAVAILABLE";
      err.isServiceUnavailable = true;
      err.response = error.response;
      return err;
    }

    if (status && status >= 500) {
      const err = new Error(
        "Ocurrió un problema temporal en el servidor. Por favor, intenta nuevamente en unos momentos."
      ) as AppError;
      err.status = status;
      err.code = backendCode || "SERVER_ERROR";
      err.isServerError = true;
      err.response = error.response;
      return err;
    }

    if (status === 401) {
      const err = new Error(
        extractDetailString(data?.detail) ||
          "Tu sesión ha expirado. Por favor, inicia sesión nuevamente."
      ) as AppError;
      err.status = 401;
      err.code = backendCode;
      err.response = error.response;
      return err;
    }

    if (status === 429) {
      const err = new Error(
        "Demasiados intentos. Por favor, espera unos momentos antes de volver a intentar."
      ) as AppError;
      err.status = 429;
      err.code = backendCode;
      err.response = error.response;
      return err;
    }

    const safeDetail =
      extractDetailString(data?.detail) ||
      (typeof data?.message === "string" && data.message.trim() ? data.message : null) ||
      "No se pudo completar la solicitud. Verifica los datos e intenta nuevamente.";

    const err = new Error(safeDetail) as AppError;
    err.status = status || 400;
    err.code = backendCode;
    err.response = error.response;
    return err;
  }

  const err = new Error(
    error instanceof Error && error.message
      ? error.message
      : "Ocurrió un error inesperado. Por favor, intenta nuevamente."
  ) as AppError;
  err.status = (error as any)?.status || 500;
  err.original = error;
  return err;
};