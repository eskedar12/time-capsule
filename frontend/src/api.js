import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function getErrorMessage(error) {
  return (
    error.response?.data?.message ||
    error.message ||
    "Something went wrong. Please try again."
  );
}

export async function registerUser(payload) {
  const { data } = await api.post("/auth/register", payload);
  return data;
}

export async function loginUser(payload) {
  const { data } = await api.post("/auth/login", payload);
  return data;
}

export async function getMe() {
  const { data } = await api.get("/auth/me");
  return data.user;
}

export async function updateProfile(payload) {
  const { data } = await api.patch("/auth/me", payload);
  return data.user;
}

export async function changePassword(payload) {
  const { data } = await api.patch("/auth/password", payload);
  return data;
}

export async function verifyEmail(token) {
  const { data } = await api.post("/auth/verify-email", { token });
  return data;
}

export async function resendVerification() {
  const { data } = await api.post("/auth/resend-verification");
  return data;
}

export async function forgotPassword(email) {
  const { data } = await api.post("/auth/forgot-password", { email });
  return data;
}

export async function resetPassword(token, password) {
  const { data } = await api.post("/auth/reset-password", { token, password });
  return data;
}

export async function listCapsules(type = "mine") {
  const { data } = await api.get("/capsules", { params: { type } });
  return data.capsules;
}

export async function getCapsule(id) {
  const { data } = await api.get(`/capsules/${id}`);
  return data.capsule;
}

export async function openCapsuleByToken(token) {
  const { data } = await api.get(`/capsules/open/${token}`);
  return data.capsule;
}

export async function createCapsule(formData) {
  const { data } = await api.post("/capsules", formData);
  return data.capsule;
}

export async function deleteCapsule(id) {
  const { data } = await api.delete(`/capsules/${id}`);
  return data;
}
