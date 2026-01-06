import axios from "axios";

const axiosServerInstance = axios.create({
  baseURL: "http://localhost:8000/api",
  headers: {
    "Content-Type": "application/json",
  },
  paramsSerializer: (params) => {
    return Object.keys(params)
      .map((key) => {
        if (Array.isArray(params[key])) {
          return params[key].map((value) => `${key}=${value}`).join("&");
        }
        return `${key}=${params[key]}`;
      })
      .join("&");
  },
});

export default axiosServerInstance;
