
import api from "./api";

import type {
  LoginCredentials,
  RegisterData,
  AuthTokens,
  UserProfile,
  RegisterResponse,
} from "../types/auth";

// Login with email and password
export const loginUser = async (
  credentials: LoginCredentials
): Promise<AuthTokens> => {
  const response = await api.post<AuthTokens>(
    "/auth/login/",
    credentials
  );

  return response.data;
};

// Register a new patient account
export const registerUser = async (
  data: RegisterData
): Promise<RegisterResponse> => {
  const response = await api.post<RegisterResponse>(
    "/auth/register/",
    data
  );

  return response.data;
};

// Get authenticated user profile
export const getUserProfile = async (): Promise<UserProfile> => {
  const response = await api.get<UserProfile>(
    "/auth/profile/"
  );

  return response.data;
};

// Refresh access token
export const refreshAccessToken = async (
  refresh: string
): Promise<{ access: string }> => {
  const response = await api.post<{ access: string }>(
    "/auth/token/refresh/",
    { refresh }
  );

  return response.data;
};

// Logout and blacklist refresh token
export const logoutUser = async (
  refresh: string
): Promise<void> => {
  await api.post("/auth/logout/", { refresh });
};
