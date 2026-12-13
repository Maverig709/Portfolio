const COINGECKO_BASE = 'https://api.coingecko.com/api/v3';

export async function fetchLiveMarkets(coinIds) {
  const ids = coinIds.join(',');
  const url = `${COINGECKO_BASE}/coins/markets?vs_currency=usd&ids=${encodeURIComponent(ids)}&order=market_cap_desc&sparkline=true&price_change_percentage=24h`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`CoinGecko HTTP ${res.status}`);
  }
  return res.json();
}

export async function fetchLiveFiatRates() {
  const url = `${COINGECKO_BASE}/simple/price?ids=tether&vs_currencies=usd,eur,rub`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`CoinGecko rates HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!data?.tether) throw new Error('Invalid rates payload');
  return {
    USD: data.tether.usd || 1,
    EUR: data.tether.eur || 0.92,
    RUB: data.tether.rub || 98.5
  };
}

export async function fetchCoinHistory(coinId, days) {
  const url = `${COINGECKO_BASE}/coins/${encodeURIComponent(coinId)}/market_chart?vs_currency=usd&days=${days}`;
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`CoinGecko history HTTP ${res.status}`);
  }
  const data = await res.json();
  if (!Array.isArray(data?.prices)) throw new Error('Invalid chart payload');
  return data.prices; // [[timestampMs, priceUsd], ...]
}
