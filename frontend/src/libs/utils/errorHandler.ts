import axios from "axios";

export const errorHandler = (error: any): Error => {
  if (axios.isAxiosError(error)) {
    const err = new Error(
      error.response?.data?.message || error.message
    ) as any;
    err.status = error.response?.status || 500;
    return err;
  }

  const err = new Error("Unknown error occurred") as any;
  err.status = 500;
  return err;
};
