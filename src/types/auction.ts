export type PlateCategory = 'all' | 'vip' | 'mirror' | 'triple' | 'ending';

export type FrameFinish = 'carbon' | 'crimson' | 'ember' | 'gold';

export type PlateCameraPreset = 'front' | 'angle' | 'top' | 'podium';

export type PaymentMethod = 'uzcard' | 'humo' | 'payme' | 'click' | 'visa';

export type AppSection = 'auction' | 'constructor' | 'monitoring' | 'payments';

export interface BidPoint {
  time: string;
  amount: number;
  bidder: string;
  isUser?: boolean;
}

export interface PlateLot {
  id: string;
  lotNumber: string;
  regionCode: string;
  regionName: string;
  leftLetters: string;
  digits: string;
  rightLetters: string;
  category: Exclude<PlateCategory, 'all'>;
  plateType: 'physical' | 'vip-legal';
  startPrice: number;
  currentBid: number;
  minStep: number;
  depositAmount: number;
  bidsCount: number;
  endsAt: number; // Unix timestamp ms
  isWatched: boolean;
  userBidStatus: 'none' | 'leading' | 'outbid' | 'won';
  userLastBid?: number;
  bidHistory: BidPoint[];
}

export interface PaymentTransaction {
  id: string;
  type: 'topup' | 'deposit_lock' | 'deposit_refund' | 'lot_payment';
  title: string;
  amount: number;
  method: PaymentMethod;
  status: 'completed' | 'locked' | 'refunded';
  timestamp: number;
  cardLast4?: string;
  lotNumber?: string;
}

export interface MonitoringAlert {
  id: string;
  lotId: string;
  plateDisplay: string;
  type: 'outbid' | 'leading' | 'ending_soon' | 'payment';
  message: string;
  timestamp: number;
  read: boolean;
}

export interface WalletState {
  availableBalance: number;
  lockedDeposit: number;
  totalSpent: number;
}
