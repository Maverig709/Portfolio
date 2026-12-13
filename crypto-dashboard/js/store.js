const STORAGE_KEY = 'pulsefolio_crypto_v1';

function readStorage() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function writeStorage(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

const saved = readStorage();

export const COIN_COLORS = {
  bitcoin: '#f7931a',
  ethereum: '#627eea',
  solana: '#14f195',
  'the-open-network': '#0098ea',
  binancecoin: '#f3ba2f',
  ripple: '#38bdf8'
};

export const store = {
  fiat: saved?.fiat || 'USD', // 'USD' | 'EUR' | 'RUB'
  fiatRates: { USD: 1, EUR: 0.92, RUB: 98.5 },
  coins: [],
  portfolio: saved?.portfolio || [
    { id: 'bitcoin', amount: 0.28 },
    { id: 'ethereum', amount: 2.4 },
    { id: 'solana', amount: 18 },
    { id: 'the-open-network', amount: 420 }
  ],
  selectedCoinId: 'bitcoin',
  chartDays: 7,
  historyCache: {}, // { `${coinId}_${days}`: [[ts, price], ...] }
  apiStatus: 'loading', // 'loading' | 'live' | 'fallback'
  lastUpdated: null,
  converter: {
    amount: 1,
    from: 'bitcoin',
    to: 'RUB'
  }
};

export function persistStore() {
  writeStorage({
    fiat: store.fiat,
    portfolio: store.portfolio
  });
}

export function getCoin(id) {
  return store.coins.find((c) => c.id === id);
}

export function getFiatSymbol(fiat = store.fiat) {
  if (fiat === 'RUB') return '₽';
  if (fiat === 'EUR') return '€';
  return '$';
}

export function convertFromUsd(usdVal, fiat = store.fiat) {
  const rate = store.fiatRates[fiat] || 1;
  return usdVal * rate;
}

export function formatFiat(usdVal, fiat = store.fiat) {
  const val = convertFromUsd(usdVal, fiat);
  const sym = getFiatSymbol(fiat);
  const decimals = Math.abs(val) < 10 ? 2 : Math.abs(val) < 1000 ? 2 : 0;
  const formatted = val.toLocaleString('ru-RU', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals
  });
  return fiat === 'USD' ? `$${formatted}` : `${formatted} ${sym}`;
}

export function formatCompactUsd(usdVal) {
  const val = convertFromUsd(usdVal);
  const sym = getFiatSymbol();
  if (val >= 1e12) return `${(val / 1e12).toFixed(2)} трлн ${sym}`;
  if (val >= 1e9) return `${(val / 1e9).toFixed(1)} млрд ${sym}`;
  if (val >= 1e6) return `${(val / 1e6).toFixed(1)} млн ${sym}`;
  return formatFiat(usdVal);
}

export function getPortfolioSummary() {
  let totalUsd = 0;
  let weighted24h = 0;

  const holdings = store.portfolio
    .map((item) => {
      const coin = getCoin(item.id);
      if (!coin || item.amount <= 0) return null;
      const valueUsd = coin.current_price * item.amount;
      totalUsd += valueUsd;
      weighted24h += valueUsd * (coin.price_change_percentage_24h || 0);
      return {
        ...item,
        coin,
        valueUsd
      };
    })
    .filter(Boolean)
    .sort((a, b) => b.valueUsd - a.valueUsd);

  const change24hPct = totalUsd > 0 ? weighted24h / totalUsd : 0;
  const change24hUsd = totalUsd * (change24hPct / 100);

  return {
    totalUsd,
    change24hPct,
    change24hUsd,
    holdings
  };
}

export function upsertHolding(coinId, amount) {
  const num = Number(amount);
  if (!coinId || Number.isNaN(num) || num < 0) return;
  const idx = store.portfolio.findIndex((p) => p.id === coinId);
  if (num === 0) {
    if (idx >= 0) store.portfolio.splice(idx, 1);
  } else if (idx >= 0) {
    store.portfolio[idx].amount = num;
  } else {
    store.portfolio.push({ id: coinId, amount: num });
  }
  persistStore();
}

export function buildSyntheticHistory(coin, days) {
  const endPrice = coin ? coin.current_price : 100;
  const pointsCount = days <= 7 ? 28 : days <= 30 ? 30 : 45;
  const now = Date.now();
  const stepMs = (days * 86400 * 1000) / pointsCount;
  const arr = [];
  let p = endPrice * (days <= 7 ? 0.94 : 0.84);
  for (let i = 0; i < pointsCount; i++) {
    const wave = Math.sin(i * 0.65 + endPrice) * 0.018;
    const trend = (endPrice - p) / Math.max(1, pointsCount - i);
    p = Math.max(0.01, p + trend + p * wave);
    arr.push([now - (pointsCount - 1 - i) * stepMs, p]);
  }
  arr[arr.length - 1][1] = endPrice;
  return arr;
}
