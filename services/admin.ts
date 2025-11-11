import axios, { AxiosError } from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340";
axios.defaults.withCredentials = true;

// Error handling utilities
interface ApiError {
  message: string;
  errors?: Record<string, string>;
  status?: number;
}

export class AdminServiceError extends Error {
  public status?: number;
  public errors?: Record<string, string>;

  constructor(message: string, status?: number, errors?: Record<string, string>) {
    super(message);
    this.name = 'AdminServiceError';
    this.status = status;
    this.errors = errors;
  }
}

// Extract error message from axios error response
function extractErrorMessage(error: any): ApiError {
  if (error.response) {
    // Server responded with error status
    const { status, data } = error.response;
    return {
      message: data?.message || `Server error (${status})`,
      errors: data?.errors,
      status
    };
  } else if (error.request) {
    // Network error - no response received
    return {
      message: 'Network error. Please check your connection and try again.',
      status: 0
    };
  } else {
    // Other error
    return {
      message: error.message || 'An unexpected error occurred',
    };
  }
}

// Retry mechanism for network failures
async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delay: number = 1000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error: any) {
      lastError = error;
      
      // Don't retry on client errors (4xx) or authentication errors
      if (error.response?.status >= 400 && error.response?.status < 500) {
        break;
      }
      
      // Don't retry on the last attempt
      if (attempt === maxRetries) {
        break;
      }
      
      // Wait before retrying with exponential backoff
      await new Promise(resolve => setTimeout(resolve, delay * attempt));
    }
  }
  
  throw lastError;
}

// Enhanced error handling wrapper
function handleServiceError(error: any): never {
  const apiError = extractErrorMessage(error);
  throw new AdminServiceError(apiError.message, apiError.status, apiError.errors);
}

export type AdminLoginResponse = { success?: boolean; step?: "otp_required" };

export async function adminLogin(username: string, password: string): Promise<AdminLoginResponse> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/login`, { username, password });
      return data as AdminLoginResponse;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminVerifyOtp(username: string, otp: string): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/verify-otp`, { username, otp });
      return data as { success: boolean };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminResendOtp(username: string): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/resend-otp`, { username });
      return data as { success: boolean };
    }, 1);
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminLogout(): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/logout`);
      return data as { success: boolean };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminLinkWallet(evmAddress: string): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/link-wallet`, { evmAddress });
      return data as { success: boolean };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminLinkTelegram(telegramUser: any): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/link-telegram`, { telegramUser });
      return data as { success: boolean };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminUnlinkWallet(): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/unlink-wallet`);
      return data as { success: boolean };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminUnlinkTelegram(): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/unlink-telegram`);
      return data as { success: boolean };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export type AdminMe = {
  id?: string;
  username: string;
  role: 'admin' | 'super';
  tgLinked: boolean;
  tgUserId?: string;
  tgUsername?: string;
  evmAddress?: string;
  hasWalletLinked: boolean;
  hasTelegramLinked: boolean;
};

// Admin Management Interfaces
export interface AdminListItem {
  id: string;
  username: string;
  role: 'admin' | 'super';
  createdAt: string;
  lastLogin?: string;
  hasTelegramLinked: boolean;
  hasWalletLinked: boolean;
  tgUsername?: string;
  evmAddress?: string;
}

export interface AdminDetails extends AdminListItem {
  tgUserId?: string;
  recentActivity: AuditLogEntry[];
}

export interface AuditLogEntry {
  _id: string;
  adminId: string;
  action: string;
  details: any;
  ipAddress?: string;
  createdAt: string;
}

export interface CreateAdminRequest {
  username: string;
  password: string;
  role: 'admin' | 'super';
  evmAddress?: string;
}

export interface UpdateAdminRequest {
  role?: 'admin' | 'super';
  password?: string;
}

export interface PaginationParams {
  page?: number;
  limit?: number;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string>;
}

export async function adminGetMe(): Promise<AdminMe> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/me`);
      return data as AdminMe;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export type ContactRequest = {
  _id: string;
  orderId: string;
  partyA: string;
  partyB?: string;
  partyAContact?: string;
  partyBContact?: string;
  partyAContactMethod?: string;
  partyBContactMethod?: string;
  requesterMessage?: string;
  assignedAdminId?: string;
  assignedAt?: string;
  status: 'pending' | 'assigned' | 'closed';
  orderLink?: string;
  dealAddress?: string;
  createdAt: string;
};

export async function adminListContacts(params: { status?: 'pending'|'assigned'|'closed'; mine?: boolean; page?: number; limit?: number; }): Promise<{ data: ContactRequest[]; page: number; limit: number; total: number; }> {
  try {
    return await withRetry(async () => {
      const query: any = {};
      if (params.status) query.status = params.status;
      if (params.mine) query.mine = 'true';
      if (params.page) query.page = String(params.page);
      if (params.limit) query.limit = String(params.limit);
      const { data } = await axios.get(`${API_BASE_URL}/api/v1/contacts`, { params: query });
      return data as any;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminGetContact(id: string): Promise<{ data: ContactRequest }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/v1/contacts/${id}`);
      return data as any;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminCloseContact(id: string, dealAddress: `0x${string}` | string): Promise<{ success: boolean; data: ContactRequest }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.patch(`${API_BASE_URL}/api/v1/contacts/${id}`, { dealAddress });
      return data as any;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

// Asset Request Management Types and Functions
export type AssetRequest = {
  _id: string;
  assetName: string;
  description?: string;
  approxFDV?: string;
  contactMethod: 'Telegram' | 'WhatsApp' | 'Email' | 'Discord';
  contactInfo: string;
  creator: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNotes?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  createdAt: string;
};

export async function adminListRequests(params: { 
  status?: 'pending' | 'approved' | 'rejected'; 
  page?: number; 
  limit?: number; 
}): Promise<{ 
  data: AssetRequest[]; 
  pagination: { page: number; limit: number; total: number; }; 
}> {
  try {
    return await withRetry(async () => {
      const query: any = {};
      if (params.status) query.status = params.status;
      if (params.page) query.page = String(params.page);
      if (params.limit) query.limit = String(params.limit);
      
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/requests`, { params: query });
      return data;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminGetRequest(id: string): Promise<{ data: AssetRequest }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/requests/${id}`);
      return data;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminUpdateRequestStatus(
  id: string, 
  status: 'pending' | 'approved' | 'rejected', 
  adminNotes?: string
): Promise<{ success: boolean; data: AssetRequest }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.patch(`${API_BASE_URL}/api/admin/requests/${id}`, { 
        status, 
        adminNotes 
      });
      return data;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminDeleteRequest(id: string): Promise<{ success: boolean }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.delete(`${API_BASE_URL}/api/admin/requests/${id}`);
      return data;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

// Admin Management Service Functions

export async function adminListAdmins(params: PaginationParams = {}): Promise<PaginatedResponse<AdminListItem>> {
  try {
    return await withRetry(async () => {
      const query: any = {};
      if (params.page) query.page = String(params.page);
      if (params.limit) query.limit = String(params.limit);
      
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/admins`, { params: query });
      return data as PaginatedResponse<AdminListItem>;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminGetAdminDetails(id: string): Promise<AdminDetails> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/admins/${id}`);
      return data.data as AdminDetails;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminCreateAdmin(request: CreateAdminRequest): Promise<ApiResponse<AdminListItem>> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/admins`, request);
      return data as ApiResponse<AdminListItem>;
    }, 1); // Don't retry create operations to avoid duplicates
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminUpdateAdmin(id: string, request: UpdateAdminRequest): Promise<ApiResponse<AdminListItem>> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.put(`${API_BASE_URL}/api/admin/admins/${id}`, request);
      return data as ApiResponse<AdminListItem>;
    }, 1); // Don't retry update operations to avoid conflicts
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminDeleteAdmin(id: string): Promise<ApiResponse<void>> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.delete(`${API_BASE_URL}/api/admin/admins/${id}`);
      return data as ApiResponse<void>;
    }, 1); // Don't retry delete operations to avoid errors
  } catch (error) {
    handleServiceError(error);
  }
}

// Deal Management Types and Functions
export interface CreateDealRequest {
  chainId: number;
  orderId: string;
  seller: string;
  buyer: string;
  sellToken: string;
  sellAmount: string; // integer string (wei)
  buyToken: string;
  buyAmount: string; // integer string (wei)
  stakingContract?: string;
  stakingRequirement?: string; // integer string (wei)
  releaseDate?: number; // seconds since epoch
  vesting?: {
    totalAmount?: string; // integer string (wei)
    startDate?: number; // seconds
    duration?: number; // seconds
    cliff?: number; // seconds
  };
}

export interface CreateDealResponse {
  success: boolean;
  message: string;
  data: {
    dealAddress: string;
    txHash: string;
    orderId: string;
    seller: string;
    buyer: string;
    blockNumber: string;
    gasUsed: string;
  };
}

export interface DealDetails {
  success: boolean;
  data: {
    contractAddress: string;
    orderId: string;
    orderData: {
      assetName: string;
      orderType: string;
      onChainStatus: string;
      dealCreatedAt?: string;
      dealCreatedBy?: string;
    };
    contractState: {
      seller: string;
      buyer: string;
      sellToken: string;
      sellAmount: string;
      buyToken: string;
      buyAmount: string;
      status: number;
    };
  };
}

export async function adminCreateDeal(dealData: CreateDealRequest): Promise<CreateDealResponse> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/deals`, dealData);
      return data as CreateDealResponse;
    }, 1); // Don't retry deal creation to avoid duplicates
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminRecordDeal(payload: { orderId: string; txHash: string; chainId?: number; }): Promise<CreateDealResponse> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/deals/record`, payload);
      return data as CreateDealResponse;
    }, 1);
  } catch (error) {
    handleServiceError(error);
  }
}

// Chains
export interface ChainInfo {
  chainId: number;
  name: string;
  explorer?: string;
  rpcUrl?: string;
  factoryAddress?: string;
}

export async function adminGetChains(): Promise<ChainInfo[]> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/chains`);
      // Endpoint returns { supportedChains: [...] }
      const list = (data?.supportedChains || []) as ChainInfo[];
      return list;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

// Factory Admin Management
export async function adminGetFactoryAdmins(chainId: number): Promise<{ chainId: number; chainName: string; superAdmin: string; admins: string[] }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/factory-admins`, { params: { chainId } });
      return data as { chainId: number; chainName: string; superAdmin: string; admins: string[] };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminAddFactoryAdmin(params: { chainId: number; adminAddress: string }): Promise<{ success: boolean; txHash: string }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/factory-admins/add`, params);
      return data as { success: boolean; txHash: string };
    }, 1);
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminRemoveFactoryAdmin(params: { chainId: number; adminAddress: string }): Promise<{ success: boolean; txHash: string }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/factory-admins/remove`, params);
      return data as { success: boolean; txHash: string };
    }, 1);
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminGetDealDetails(contractAddress: string): Promise<DealDetails> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/deals/${contractAddress}`);
      return data as DealDetails;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

// Dashboard Statistics Types and Functions
export interface DashboardStats {
  totalDeals: number;
  activeDeals: number;
  pendingRequests: number;
  completedToday: number;
  pendingAssetRequests: number;
  totalUsers: number;
  totalAdmins: number;
  myAssignedContacts: number;
  recentActivity: RecentActivityItem[];
}

export interface RecentActivityItem {
  id: string;
  action: string;
  admin: {
    username: string;
    role: string;
  } | null;
  meta: any;
  ip: string;
  createdAt: string;
}

export async function adminGetAllDeals(): Promise<{ deals: any[] }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/deals/all`);
      return data as { deals: any[] };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminGetMyDeals(): Promise<{ deals: any[] }> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/deals/mine`);
      return data as { deals: any[] };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminGetStats(): Promise<DashboardStats> {
  try {
    return await withRetry(async () => {
      const { data } = await axios.get(`${API_BASE_URL}/api/admin/stats`);
      return data.data as DashboardStats;
    });
  } catch (error) {
    handleServiceError(error);
  }
}

// Admin Telegram deep-link session
export async function adminStartTelegramLinkSession(): Promise<{ success: boolean; code: string; expiresAt: number; deepLink?: string }>{
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/telegram/link-session`);
      return data as { success: boolean; code: string; expiresAt: number; deepLink?: string };
    });
  } catch (error) {
    handleServiceError(error);
  }
}

// Password reset flows
export async function adminForgotPassword(username: string): Promise<{ success: boolean }>{
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/password/forgot`, { username });
      return data as { success: boolean };
    }, 1);
  } catch (error) {
    handleServiceError(error);
  }
}

export async function adminResetPassword(params: { username: string; token: string; newPassword: string }): Promise<{ success: boolean }>{
  try {
    return await withRetry(async () => {
      const { data } = await axios.post(`${API_BASE_URL}/api/admin/password/reset`, params);
      return data as { success: boolean };
    }, 1);
  } catch (error) {
    handleServiceError(error);
  }
}
