import axios from "axios";
import type {
  LoginCredentials,
  RegisterData,
  AuthResponse,
} from "@/types/Auth";

const API_URL = "/api";

const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export const login = async (
  credentials: LoginCredentials,
): Promise<AuthResponse> => {
  const params = new URLSearchParams();
  params.append("username", credentials.email);
  params.append("password", credentials.password);

  const response = await axios.post(`${API_URL}/auth/login`, params, {
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
  });
  return response.data;
};

export const register = async (data: RegisterData): Promise<AuthResponse> => {
  const response = await axios.post(`${API_URL}/auth/register`, data);
  return response.data;
};

export const googleLogin = () => {
  if (typeof window !== "undefined") {
    window.location.href = `${BACKEND_URL}/api/auth/google`;
  }
};

export const exchangeGoogleCode = async (
  code: string,
): Promise<AuthResponse> => {
  const response = await axios.post(`${API_URL}/auth/google/exchange`, {
    code,
  });
  return response.data;
};
