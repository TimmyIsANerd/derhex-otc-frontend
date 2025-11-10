import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340";

axios.defaults.withCredentials = true;

export const getProfile = async () => {
  const response = await axios.get(`${API_BASE_URL}/api/user/profile`);
  return response.data;
};

export const updateProfile = async (data: any) => {
  const response = await axios.put(`${API_BASE_URL}/api/user/profile`, data);
  return response.data;
};

