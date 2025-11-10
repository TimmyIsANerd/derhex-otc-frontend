import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_SERVER_API || "http://localhost:1340";

axios.defaults.withCredentials = true;

export interface MyDeal {
  id?: string;
  assetName?: string;
  orderType?: 'buy' | 'sell';
  contractAddress?: `0x${string}` | string;
  onChainStatus?: 'CREATED' | 'AWAITING_COUNTERPARTY_DEPOSIT' | 'BOTH_FUNDED' | 'COMPLETED' | 'CANCELED';
  date?: string;
  counterpartyAddress?: string | null;
  chainId?: number;
  network?: string;
}

export const getMyDeals = async (): Promise<{ deals: MyDeal[] }> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/deals/mine`);
  return response.data;
};

export const resolveDealByOrderId = async (orderId: string): Promise<{
  orderId: string;
  contractAddress: `0x${string}` | string;
  seller?: string;
  buyer?: string;
  status?: string;
  createdAt?: string;
  chainId?: number;
  network?: string;
}> => {
  const response = await axios.get(`${API_BASE_URL}/api/v1/deals/resolve/${orderId}`);
  return response.data;
};

