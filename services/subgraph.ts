import axios from "axios";

const SUBGRAPH_URL_RISE = process.env.NEXT_PUBLIC_SUBGRAPH_URL_RISE_SEPOLIA || "";
const SUBGRAPH_URL_CHAPEL = process.env.NEXT_PUBLIC_SUBGRAPH_URL_CHAPEL || "";

export interface SubgraphDeal {
  id: string;
  dealAddress: string;
  seller: string;
  buyer: string;
  sellToken: string;
  sellAmount: string;
  buyToken: string;
  buyAmount: string;
  status: string;
  sellerDeposited: boolean;
  buyerDeposited: boolean;
  createdAt: string;
  orderId: string;
  releaseDate: string;
  feeBps: string;
  feeCollector: string;
}

export interface EnrichedDeal extends SubgraphDeal {
  chainId: number;
  network: string;
}

// Try multiple query approaches since subgraph syntax can vary
const DEALS_BY_SELLER_QUERY = `
  query DealsBySeller($party: Bytes!) {
    deals(
      where: { seller: $party }, 
      orderBy: createdAt, 
      orderDirection: desc,
      first: 1000
    ) {
      id
      dealAddress
      seller
      buyer
      sellToken
      sellAmount
      buyToken
      buyAmount
      status
      sellerDeposited
      buyerDeposited
      createdAt
      orderId
      releaseDate
      feeBps
      feeCollector
    }
  }
`;

const DEALS_BY_BUYER_QUERY = `
  query DealsByBuyer($party: Bytes!) {
    deals(
      where: { buyer: $party }, 
      orderBy: createdAt, 
      orderDirection: desc,
      first: 1000
    ) {
      id
      dealAddress
      seller
      buyer
      sellToken
      sellAmount
      buyToken
      buyAmount
      status
      sellerDeposited
      buyerDeposited
      createdAt
      orderId
      releaseDate
      feeBps
      feeCollector
    }
  }
`;

async function querySubgraph(url: string, party: string): Promise<SubgraphDeal[]> {
  if (!url) {
    console.warn("Subgraph URL not configured");
    return [];
  }

  const partyLower = party.toLowerCase();
  const allDeals: SubgraphDeal[] = [];

  try {
    console.log(`Querying subgraph at: ${url}`);
    console.log(`For party: ${partyLower}`);

    // Query as seller
    try {
      const { data: sellerData } = await axios.post(
        url,
        {
          query: DEALS_BY_SELLER_QUERY,
          variables: { party: partyLower },
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 10000,
          withCredentials: false, // Don't send cookies to subgraph
        }
      );

      if (sellerData.errors) {
        console.error("Seller query errors:", sellerData.errors);
      } else {
        const sellerDeals = sellerData?.data?.deals || [];
        console.log(`Found ${sellerDeals.length} deals as seller`);
        allDeals.push(...sellerDeals);
      }
    } catch (e: any) {
      console.error("Seller query failed:", e.message);
    }

    // Query as buyer
    try {
      const { data: buyerData } = await axios.post(
        url,
        {
          query: DEALS_BY_BUYER_QUERY,
          variables: { party: partyLower },
        },
        {
          headers: { "Content-Type": "application/json" },
          timeout: 10000,
          withCredentials: false, // Don't send cookies to subgraph
        }
      );

      if (buyerData.errors) {
        console.error("Buyer query errors:", buyerData.errors);
      } else {
        const buyerDeals = buyerData?.data?.deals || [];
        console.log(`Found ${buyerDeals.length} deals as buyer`);
        allDeals.push(...buyerDeals);
      }
    } catch (e: any) {
      console.error("Buyer query failed:", e.message);
    }

    // Deduplicate by dealAddress
    const uniqueDeals = Array.from(
      new Map(allDeals.map(deal => [deal.dealAddress.toLowerCase(), deal])).values()
    );

    console.log(`Total unique deals: ${uniqueDeals.length}`);
    if (uniqueDeals.length > 0) {
      console.log("Sample deal:", uniqueDeals[0]);
    }

    return uniqueDeals;
  } catch (error: any) {
    console.error("Failed to query subgraph:", error.message);
    if (error.response) {
      console.error("Error response:", error.response.data);
    }
    return [];
  }
}

export async function getMyDealsFromSubgraph(walletAddress: string): Promise<EnrichedDeal[]> {
  if (!walletAddress) return [];

  const party = walletAddress.toLowerCase();
  const results: EnrichedDeal[] = [];

  // Query Rise Sepolia
  if (SUBGRAPH_URL_RISE) {
    const riseDeals = await querySubgraph(SUBGRAPH_URL_RISE, party);
    results.push(
      ...riseDeals.map((deal) => ({
        ...deal,
        dealAddress: deal.dealAddress.toLowerCase(),
        seller: deal.seller.toLowerCase(),
        buyer: deal.buyer.toLowerCase(),
        sellToken: deal.sellToken.toLowerCase(),
        buyToken: deal.buyToken.toLowerCase(),
        feeCollector: deal.feeCollector.toLowerCase(),
        chainId: 11155931,
        network: "Rise Sepolia",
      }))
    );
  }

  // Query BSC Chapel
  if (SUBGRAPH_URL_CHAPEL) {
    const chapelDeals = await querySubgraph(SUBGRAPH_URL_CHAPEL, party);
    results.push(
      ...chapelDeals.map((deal) => ({
        ...deal,
        dealAddress: deal.dealAddress.toLowerCase(),
        seller: deal.seller.toLowerCase(),
        buyer: deal.buyer.toLowerCase(),
        sellToken: deal.sellToken.toLowerCase(),
        buyToken: deal.buyToken.toLowerCase(),
        feeCollector: deal.feeCollector.toLowerCase(),
        chainId: 97,
        network: "BSC Testnet",
      }))
    );
  }

  // Sort by creation date (newest first)
  results.sort((a, b) => {
    const timeA = parseInt(a.createdAt) || 0;
    const timeB = parseInt(b.createdAt) || 0;
    return timeB - timeA;
  });

  return results;
}
