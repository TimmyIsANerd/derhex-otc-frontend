import axios from 'axios';

const API_URL = process.env.NEXT_PUBLIC_SERVER_API;

export const getRequests = async (page: number, limit: number) => {
  const response = await axios.get(`${API_URL}/api/v1/requests`, {
    params: { page, limit },
    withCredentials: true,
  });
  return response.data;
};

export const updateRequest = async (id: string, data: any) => {
  const response = await axios.put(`${API_URL}/api/v1/requests/${id}`, data, {
    withCredentials: true,
  });
  return response.data;
};

export const deleteRequest = async (id: string) => {
  const response = await axios.delete(`${API_URL}/api/v1/requests/${id}`, {
    withCredentials: true,
  });
  return response.data;
};

export const createRequest = async (data: any) => {
  const response = await axios.post(`${API_URL}/api/v1/requests`, data, {
    withCredentials: true,
  });
  return response.data;
};
