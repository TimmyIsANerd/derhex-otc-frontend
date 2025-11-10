import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340";

axios.defaults.withCredentials = true;

export const createOrder = async (orderData: any) => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/orders`, orderData);
  return response.data;
};

export const getOrders = async (page: number, limit: number, searchTerm?: string, assetType?: string, orderType?: string) => {
  const params: any = { page, limit };

  if (searchTerm) {
    params.searchTerm = searchTerm;
  }
  if (assetType && assetType !== "All") {
    params.assetType = assetType;
  }
  if (orderType && orderType !== "All") {
    params.orderType = orderType;
  }

  const response = await axios.get(`${API_BASE_URL}/api/v1/orders`, {
    params,
  });
  return response.data;
};

export const getMyOrders = async (page: number, limit: number) => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/orders/mine`, {
    params: { page, limit },
  });
  return response.data;
};

export const deleteOrder = async (orderId: string) => {
  const response = await axios.delete(`${API_BASE_URL}/api/v1/orders/${orderId}`);
  return response.data;
};

export const updateOrder = async (orderId: string, orderData: any) => {
  const response = await axios.put(`${API_BASE_URL}/api/v1/orders/${orderId}`, orderData);
  return response.data;
};

export const getOrderById = async (orderId: string) => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/orders/${orderId}`);
  return response.data;
};

export const getRequests = async (page: number, limit: number) => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/requests`, {
    params: { page, limit },
  });
  return response.data;
};