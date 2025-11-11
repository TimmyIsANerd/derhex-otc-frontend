# Derhex OTC Frontend

A modern, decentralized over-the-counter (OTC) trading platform built with Next.js 14, enabling secure peer-to-peer cryptocurrency transactions through smart contract-based escrow services.

[![Built with Next.js](https://img.shields.io/badge/Built%20with-Next.js%2014-black?style=flat-square&logo=next.js)](https://nextjs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue?style=flat-square&logo=typescript)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS-38B2AC?style=flat-square&logo=tailwind-css)](https://tailwindcss.com)

## 🚀 Features

- **OTC Marketplace**: Browse and create buy/sell orders for cryptocurrency trades
- **Smart Contract Integration**: Direct interaction with escrow contracts via Wagmi/Viem
- **Multi-Wallet Support**: Connect with MetaMask, Coinbase Wallet, Trust Wallet, Brave Wallet, and more
- **Telegram Integration**: Seamless user authentication and notifications through Telegram bot
- **Deal Management**: Track and manage your active deals with real-time status updates
- **Admin Dashboard**: Comprehensive administrative interface for platform management
- **Responsive Design**: Beautiful UI built with Shadcn/ui and Tailwind CSS

## 🛠️ Tech Stack

- **Framework**: Next.js 14 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS with Radix UI components
- **Web3**: Wagmi v2 + Viem v2 for wallet connections and contract interactions
- **State Management**: TanStack Query (React Query) for server state
- **Forms**: React Hook Form with Zod validation
- **UI Components**: Shadcn/ui component library
- **Animations**: Framer Motion
- **Package Manager**: pnpm

## 📋 Prerequisites

- Node.js 18.x or higher
- pnpm (recommended) or npm
- A Web3 wallet (MetaMask, Coinbase Wallet, etc.)

## 🔧 Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd derhex-otc-frontend
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   ```

3. **Set up environment variables**
   
   Create a `.env.local` file in the root directory:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:1340
   NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID=your_walletconnect_project_id
   NEXT_PUBLIC_SUBGRAPH_URL=your_subgraph_url
   ```

4. **Run the development server**
   ```bash
   pnpm dev
   ```

   The application will be available at `http://localhost:3000`

## 📁 Project Structure

```
derhex-otc-frontend/
├── app/                      # Next.js App Router pages
│   ├── admin/               # Admin dashboard pages
│   ├── auth/                # Authentication pages
│   ├── dashboard/           # User dashboard pages
│   │   ├── deals/          # Deal management
│   │   ├── my-orders/      # User orders
│   │   └── otc-desk/       # OTC marketplace
│   └── connect-tg/         # Telegram connection flow
├── components/              # React components
│   ├── ui/                 # Shadcn/ui base components
│   ├── providers/          # Context providers
│   └── [feature-modals]    # Feature-specific modals
├── hooks/                   # Custom React hooks
├── lib/                     # Utility functions and configurations
│   ├── wallet-config.ts    # Wagmi configuration
│   └── chains.ts           # Custom chain definitions
├── services/                # API service functions
│   ├── orders.ts           # Order management
│   ├── admin.ts            # Admin operations
│   └── subgraph.ts         # Blockchain data queries
└── abis/                    # Smart contract ABIs
```

## 🔑 Key Features

### Wallet Connection
- Multi-wallet support with automatic name formatting
- WalletConnect protocol integration
- Telegram account linking

### OTC Marketplace
- Create and browse buy/sell orders
- Advanced filtering by asset type and order type
- Real-time order updates
- Contact order owners via Telegram

### Deal Management
- Track all your active deals
- Monitor deposit status
- Approve and deposit tokens directly from the UI
- View deal history and completion status

### Admin Dashboard
- User management
- Order approval workflow
- Platform statistics
- Audit log tracking

## 🌐 Supported Networks

- Rise Testnet (Chain ID: 11155931)
- BSC Testnet
- Ethereum Mainnet
- Polygon
- Arbitrum
- Optimism
- Base

## 📜 Available Scripts

```bash
# Development server
pnpm dev

# Build for production
pnpm build

# Start production server
pnpm start

# Run linting
pnpm lint

# Type checking
pnpm type-check
```

## 🔐 Environment Variables

| Variable | Description | Required |
|----------|-------------|----------|
| `NEXT_PUBLIC_API_URL` | Backend API endpoint | Yes |
| `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` | WalletConnect project ID | Yes |
| `NEXT_PUBLIC_SUBGRAPH_URL` | Subgraph endpoint for blockchain data | Yes |

## 🤝 Integration with Backend

The frontend communicates with the backend API (`derhex-otc-bot`) for:
- User authentication and management
- Order creation and retrieval
- Telegram account linking
- Admin operations

API endpoints are configured via the `NEXT_PUBLIC_API_URL` environment variable.

## 🔗 Smart Contract Integration

The frontend interacts directly with smart contracts for:
- Token approvals
- Escrow deposits
- Deal finalization
- Real-time event monitoring via subgraph

Contract ABIs are stored in the `/abis` directory and configured in `/lib/wallet-config.ts`.

## 🎨 Styling

The project uses a custom design system built on:
- Tailwind CSS for utility-first styling
- Shadcn/ui for accessible component primitives
- Custom color palette with purple/gray theme
- Responsive design with mobile-first approach

## 🐛 Troubleshooting

**Wallet not connecting?**
- Ensure your wallet extension is installed and unlocked
- Check that you're on a supported network
- Clear browser cache and try again

**Orders not loading?**
- Verify the backend API is running
- Check the `NEXT_PUBLIC_API_URL` environment variable
- Ensure you're authenticated (wallet or Telegram)

**Deals not showing?**
- Confirm the subgraph URL is correct
- Check that you're connected to the right network
- Wait a few seconds for subgraph indexing

## 📄 License

This project is part of the Derhex OTC platform.

## 🔗 Related Repositories

- [derhex-otc-bot](../derhex-otc-bot) - Backend API and Telegram bot
- [derhex-otc-contracts](../derhex-otc-contracts) - Smart contracts

## 📞 Support

For issues and questions, please contact the development team or open an issue in the repository.
