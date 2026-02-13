import axios from "axios";

export const errorHandler = (error: any): Error => {
  if (axios.isAxiosError(error)) {
    const errorMessage =
      error.response?.data?.detail ||
      error.response?.data?.message ||
      error.message ||
      "Error desconocido";

    const err = new Error(errorMessage) as any;
    err.status = error.response?.status || 500;
    return err;
  }

  const err = new Error("Unknown error occurred") as any;
  err.status = 500;
  return err;
};