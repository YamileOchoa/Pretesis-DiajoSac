import axiosClientInstance from "../axiosClientInstance";
import axiosServerInstance from "../axiosServerInstance";

export const getAxiosInstance = (env: "server" | "client") => {
  if (env === "client") {
    return axiosClientInstance;
  }
  return axiosServerInstance;
};
