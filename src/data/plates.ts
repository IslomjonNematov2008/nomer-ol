import { PaymentTransaction, PlateLot } from '../types/auction';

export const UZ_REGIONS: { code: string; name: string }[] = [
  { code: '01', name: 'Toshkent shahri' },
  { code: '10', name: 'Toshkent viloyati' },
  { code: '20', name: 'Sirdaryo viloyati' },
  { code: '25', name: 'Jizzax viloyati' },
  { code: '30', name: 'Samarqand viloyati' },
  { code: '40', name: "Farg'ona viloyati" },
  { code: '50', name: 'Namangan viloyati' },
  { code: '60', name: 'Andijon viloyati' },
  { code: '70', name: 'Qashqadaryo viloyati' },
  { code: '75', name: 'Surxondaryo viloyati' },
  { code: '80', name: 'Buxoro viloyati' },
  { code: '85', name: 'Navoiy viloyati' },
  { code: '90', name: 'Xorazm viloyati' },
  { code: '95', name: "Qoraqalpog'iston" },
];

export function formatPlateCode(lot: Pick<PlateLot, 'regionCode' | 'leftLetters' | 'digits' | 'rightLetters'>): string {
  const parts = [lot.regionCode];
  if (lot.leftLetters) parts.push(lot.leftLetters);
  parts.push(lot.digits);
  if (lot.rightLetters) parts.push(lot.rightLetters);
  return parts.join(' ');
}

export function formatUzs(amount: number): string {
  return `${Math.round(amount).toLocaleString('fr-FR').replace(/\u202f/g, ' ')} so'm`;
}

export function formatCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return '00:00:00';
  const totalSec = Math.floor(msRemaining / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return [hours, mins, secs].map((n) => String(n).padStart(2, '0')).join(':');
}

export function estimatePlateValue(digits: string, leftLetters: string, rightLetters: string): {
  categoryLabel: string;
  startPrice: number;
  deposit: number;
} {
  const d = digits.padStart(3, '0');
  const allSameDigits = d[0] === d[1] && d[1] === d[2];
  const isMirror = d[0] === d[2];
  const isRound = d.endsWith('00') || d.startsWith('00');
  const lettersSame = leftLetters && rightLetters && rightLetters === `${leftLetters}${leftLetters}`;

  if (allSameDigits && lettersSame) {
    return { categoryLabel: 'Oltin VIP toifa', startPrice: 85_000_000, deposit: 8_500_000 };
  }
  if (allSameDigits) {
    return { categoryLabel: 'Bir xil raqamlar', startPrice: 38_000_000, deposit: 3_800_000 };
  }
  if (isRound || (isMirror && lettersSame)) {
    return { categoryLabel: 'Premium kombinatsiya', startPrice: 22_000_000, deposit: 2_200_000 };
  }
  if (isMirror) {
    return { categoryLabel: "Ko'zguli raqam", startPrice: 9_500_000, deposit: 950_000 };
  }
  return { categoryLabel: 'Standart auksion toifasi', startPrice: 3_200_000, deposit: 320_000 };
}

export function createInitialLots(now = Date.now()): PlateLot[] {
  const min = 60 * 1000;
  const hr = 60 * min;

  return [
    {
      id: 'lot-01-777-zz',
      lotNumber: 'LOT-8841',
      regionCode: '01',
      regionName: 'Toshkent shahri',
      leftLetters: 'Z',
      digits: '777',
      rightLetters: 'ZZ',
      category: 'vip',
      plateType: 'physical',
      startPrice: 95_000_000,
      currentBid: 142_500_000,
      minStep: 2_500_000,
      depositAmount: 9_500_000,
      bidsCount: 19,
      endsAt: now + 2 * hr + 18 * min,
      isWatched: true,
      userBidStatus: 'leading',
      userLastBid: 142_500_000,
      bidHistory: [
        { time: '14:10', amount: 95_000_000, bidder: 'ID #4921' },
        { time: '15:05', amount: 110_000_000, bidder: 'ID #1084' },
        { time: '16:22', amount: 125_000_000, bidder: 'ID #7732' },
        { time: '17:40', amount: 135_000_000, bidder: 'ID #4921' },
        { time: '18:15', amount: 142_500_000, bidder: 'Siz', isUser: true },
      ],
    },
    {
      id: 'lot-01-001-aa',
      lotNumber: 'LOT-8842',
      regionCode: '01',
      regionName: 'Toshkent shahri',
      leftLetters: 'A',
      digits: '001',
      rightLetters: 'AA',
      category: 'vip',
      plateType: 'physical',
      startPrice: 120_000_000,
      currentBid: 186_000_000,
      minStep: 3_000_000,
      depositAmount: 12_000_000,
      bidsCount: 24,
      endsAt: now + 42 * min,
      isWatched: true,
      userBidStatus: 'outbid',
      userLastBid: 180_000_000,
      bidHistory: [
        { time: '12:00', amount: 120_000_000, bidder: 'ID #3310' },
        { time: '14:40', amount: 150_000_000, bidder: 'ID #8820' },
        { time: '16:15', amount: 168_000_000, bidder: 'ID #1944' },
        { time: '17:55', amount: 180_000_000, bidder: 'Siz', isUser: true },
        { time: '18:24', amount: 186_000_000, bidder: 'ID #9012' },
      ],
    },
    {
      id: 'lot-01-777-vip',
      lotNumber: 'LOT-8843',
      regionCode: '01',
      regionName: 'Toshkent shahri',
      leftLetters: '',
      digits: '777',
      rightLetters: 'VIP',
      category: 'vip',
      plateType: 'vip-legal',
      startPrice: 150_000_000,
      currentBid: 215_000_000,
      minStep: 5_000_000,
      depositAmount: 15_000_000,
      bidsCount: 15,
      endsAt: now + 5 * hr + 12 * min,
      isWatched: false,
      userBidStatus: 'none',
      bidHistory: [
        { time: '11:30', amount: 150_000_000, bidder: 'ID #2201' },
        { time: '13:45', amount: 180_000_000, bidder: 'ID #6619' },
        { time: '16:10', amount: 200_000_000, bidder: 'ID #4105' },
        { time: '18:02', amount: 215_000_000, bidder: 'ID #6619' },
      ],
    },
    {
      id: 'lot-10-555-oo',
      lotNumber: 'LOT-8844',
      regionCode: '10',
      regionName: 'Toshkent viloyati',
      leftLetters: 'O',
      digits: '555',
      rightLetters: 'OO',
      category: 'triple',
      plateType: 'physical',
      startPrice: 42_000_000,
      currentBid: 56_500_000,
      minStep: 1_500_000,
      depositAmount: 4_200_000,
      bidsCount: 11,
      endsAt: now + 1 * hr + 44 * min,
      isWatched: true,
      userBidStatus: 'none',
      bidHistory: [
        { time: '13:00', amount: 42_000_000, bidder: 'ID #5110' },
        { time: '15:20', amount: 49_500_000, bidder: 'ID #2091' },
        { time: '17:50', amount: 56_500_000, bidder: 'ID #5110' },
      ],
    },
    {
      id: 'lot-30-888-ss',
      lotNumber: 'LOT-8845',
      regionCode: '30',
      regionName: 'Samarqand viloyati',
      leftLetters: 'S',
      digits: '888',
      rightLetters: 'SS',
      category: 'triple',
      plateType: 'physical',
      startPrice: 48_000_000,
      currentBid: 64_000_000,
      minStep: 2_000_000,
      depositAmount: 4_800_000,
      bidsCount: 9,
      endsAt: now + 3 * hr + 5 * min,
      isWatched: false,
      userBidStatus: 'none',
      bidHistory: [
        { time: '10:40', amount: 48_000_000, bidder: 'ID #3891' },
        { time: '14:15', amount: 58_000_000, bidder: 'ID #7120' },
        { time: '17:10', amount: 64_000_000, bidder: 'ID #3891' },
      ],
    },
    {
      id: 'lot-01-070-mm',
      lotNumber: 'LOT-8846',
      regionCode: '01',
      regionName: 'Toshkent shahri',
      leftLetters: 'M',
      digits: '070',
      rightLetters: 'MM',
      category: 'mirror',
      plateType: 'physical',
      startPrice: 18_000_000,
      currentBid: 24_500_000,
      minStep: 500_000,
      depositAmount: 1_800_000,
      bidsCount: 14,
      endsAt: now + 26 * min,
      isWatched: true,
      userBidStatus: 'leading',
      userLastBid: 24_500_000,
      bidHistory: [
        { time: '15:00', amount: 18_000_000, bidder: 'ID #1402' },
        { time: '16:40', amount: 21_500_000, bidder: 'ID #5523' },
        { time: '18:05', amount: 24_500_000, bidder: 'Siz', isUser: true },
      ],
    },
    {
      id: 'lot-60-909-aa',
      lotNumber: 'LOT-8847',
      regionCode: '60',
      regionName: 'Andijon viloyati',
      leftLetters: 'A',
      digits: '909',
      rightLetters: 'AA',
      category: 'mirror',
      plateType: 'physical',
      startPrice: 12_000_000,
      currentBid: 15_500_000,
      minStep: 500_000,
      depositAmount: 1_200_000,
      bidsCount: 8,
      endsAt: now + 38 * min,
      isWatched: false,
      userBidStatus: 'none',
      bidHistory: [
        { time: '14:20', amount: 12_000_000, bidder: 'ID #6230' },
        { time: '16:55', amount: 14_000_000, bidder: 'ID #8412' },
        { time: '17:48', amount: 15_500_000, bidder: 'ID #6230' },
      ],
    },
    {
      id: 'lot-80-101-bb',
      lotNumber: 'LOT-8848',
      regionCode: '80',
      regionName: 'Buxoro viloyati',
      leftLetters: 'B',
      digits: '101',
      rightLetters: 'BB',
      category: 'mirror',
      plateType: 'physical',
      startPrice: 14_000_000,
      currentBid: 18_500_000,
      minStep: 500_000,
      depositAmount: 1_400_000,
      bidsCount: 10,
      endsAt: now + 4 * hr + 30 * min,
      isWatched: false,
      userBidStatus: 'none',
      bidHistory: [
        { time: '12:30', amount: 14_000_000, bidder: 'ID #1198' },
        { time: '15:10', amount: 16_500_000, bidder: 'ID #9034' },
        { time: '17:25', amount: 18_500_000, bidder: 'ID #1198' },
      ],
    },
    {
      id: 'lot-01-999-xx',
      lotNumber: 'LOT-8849',
      regionCode: '01',
      regionName: 'Toshkent shahri',
      leftLetters: 'X',
      digits: '999',
      rightLetters: 'XX',
      category: 'ending',
      plateType: 'physical',
      startPrice: 65_000_000,
      currentBid: 89_000_000,
      minStep: 2_000_000,
      depositAmount: 6_500_000,
      bidsCount: 16,
      endsAt: now + 19 * min,
      isWatched: false,
      userBidStatus: 'none',
      bidHistory: [
        { time: '13:15', amount: 65_000_000, bidder: 'ID #4471' },
        { time: '15:40', amount: 77_000_000, bidder: 'ID #7390' },
        { time: '18:10', amount: 89_000_000, bidder: 'ID #4471' },
      ],
    },
  ];
}

export function createInitialTransactions(now = Date.now()): PaymentTransaction[] {
  const hr = 60 * 60 * 1000;
  return [
    {
      id: 'TXN-94021',
      type: 'topup',
      title: 'Hisobni to‘ldirish · Uzcard',
      amount: 100_000_000,
      method: 'uzcard',
      status: 'completed',
      timestamp: now - 48 * hr,
      cardLast4: '4821',
    },
    {
      id: 'TXN-94058',
      type: 'deposit_lock',
      title: 'Zalog band qilindi · 01 Z 777 ZZ',
      amount: 9_500_000,
      method: 'payme',
      status: 'locked',
      timestamp: now - 12 * hr,
      lotNumber: 'LOT-8841',
    },
    {
      id: 'TXN-94064',
      type: 'deposit_lock',
      title: 'Zalog band qilindi · 01 A 001 AA',
      amount: 12_000_000,
      method: 'uzcard',
      status: 'locked',
      timestamp: now - 5 * hr,
      lotNumber: 'LOT-8842',
    },
    {
      id: 'TXN-94079',
      type: 'deposit_lock',
      title: 'Zalog band qilindi · 01 M 070 MM',
      amount: 1_800_000,
      method: 'humo',
      status: 'locked',
      timestamp: now - 2 * hr,
      lotNumber: 'LOT-8846',
    },
  ];
}
