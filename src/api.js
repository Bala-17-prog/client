import axios from "axios";

// Backend URL from Vercel environment
export const API_URL = import.meta.env.VITE_API_URL;

// Axios instance
const api = axios.create({
  baseURL: API_URL,
});

export default api;
