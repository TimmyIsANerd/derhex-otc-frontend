import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340";

axios.defaults.withCredentials = true;

interface VerifyOtpPayload {
  tgUserId: string;
  otp: string;
}

interface ResendOtpPayload {
  tgUserId: string;
}

export const verifyOtp = async (payload: VerifyOtpPayload) => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/auth/verify-otp`, payload);
  return response.data;
};

export const resendOtp = async (payload: ResendOtpPayload) => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/auth/resend-otp`, payload);
  return response.data;
};

export const loginWithWallet = async (walletAddress: string) => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/auth/login-with-wallet`, { walletAddress });
  return response;
};

export const getLinkStatus = async () => {
  const response = await axios.get(`${API_BASE_URL}/api/user/link-status`);
  return response.data;
};

export const logout = async () => {
  await axios.post(`${API_BASE_URL}/api/v1/auth/logout`);
};

export const linkWalletToTelegram = async (walletAddress: string) => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/auth/link-wallet`, { walletAddress });
  return response.data;
};

interface SendContactMessagePayload {
  telegramId: string;
  message: string;
  contactInfo: string;
  fdv?: number;
  amount?: number;
}

export const sendContactMessage = async (payload: SendContactMessagePayload) => {
  const response = await axios.post(`${API_BASE_URL}/api/v1/bot/send-contact-message`, payload);
  return response.data;
};

export const checkAuthStatus = async () => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/auth/status`);
  return response.data;
};
