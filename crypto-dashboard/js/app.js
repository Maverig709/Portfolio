import {
  fetchLiveMarkets,
  fetchLiveFiatRates,
  fetchCoinHistory
} from './api.js';

import {
  store,
  persistStore,
  getCoin,
  upsertHolding,
  buildSyntheticHistory
} from './store.js';

import {
  renderStatusAndFiat,
  renderPortfolioSummary,
  renderPriceChart,
  renderMarketTable,
  renderSelectOptions,
  renderConverterResult
} from './ui.js';

const TRACKED_IDS = ['bitcoin', 'ethereum', 'solana', 'the-open-network', 'binancecoin', 'ripple'];

async function loadFallbackData() {
  if (window.__EMBEDDED_FALLBACK_MARKET__) {
    return window.__EMBEDDED_FALLBACK_MARKET__;
  }
  const res = await fetch('./data/fallback_market.json');
  return res.json();
}

async function refreshMarketData() {
  store.apiStatus = 'loading';
  renderStatusAndFiat();

  try {
    const [coins, rates] = await Promise.all([
      fetchLiveMarkets(TRACKED_IDS),
      fetchLiveFiatRates()
    ]);
    if (Array.isArray(coins) && coins.length > 0) {
      store.coins = coins.map((c) => ({
        ...c,
        symbol: String(c.symbol || '').toUpperCase()
      }));
      store.fiatRates = rates;
      store.apiStatus = 'live';
      store.lastUpdated = new Date();
    } else {
      throw new Error('Empty CoinGecko response');
    }
  } catch (err) {
    console.warn('Using fallback market data:', err);
    if (store.coins.length === 0) {
      const fb = await loadFallbackData();
      store.coins = fb.coins || [];
      store.fiatRates = fb.fiatRates || store.fiatRates;
    }
    store.apiStatus = 'fallback';
  }

  renderStatusAndFiat();
  renderPortfolioSummary();
  renderMarketTable();
  renderSelectOptions();
  renderConverterResult();
  await loadAndRenderChart();
}

async function loadAndRenderChart() {
  const key = `${store.selectedCoinId}_${store.chartDays}`;
  if (store.historyCache[key]) {
    renderPriceChart(store.historyCache[key]);
    return;
  }

  try {
    const pts = await fetchCoinHistory(store.selectedCoinId, store.chartDays);
    store.historyCache[key] = pts;
    renderPriceChart(pts);
  } catch {
    const coin = getCoin(store.selectedCoinId);
    const fallbackPts = buildSyntheticHistory(coin, store.chartDays);
    store.historyCache[key] = fallbackPts;
    renderPriceChart(fallbackPts);
  }
}

function bindEvents() {
  document.getElementById('fiat-switcher').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-fiat]');
    if (!btn) return;
    store.fiat = btn.dataset.fiat;
    persistStore();
    renderStatusAndFiat();
    renderPortfolioSummary();
    renderMarketTable();
    loadAndRenderChart();
  });

  document.getElementById('refresh-api-btn').addEventListener('click', () => {
    store.historyCache = {};
    refreshMarketData();
  });

  document.getElementById('chart-range-tabs').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-days]');
    if (!btn) return;
    store.chartDays = Number(btn.dataset.days);
    loadAndRenderChart();
  });

  document.getElementById('market-tbody').addEventListener('click', (e) => {
    const row = e.target.closest('[data-select-coin]');
    if (!row) return;
    store.selectedCoinId = row.dataset.selectCoin;
    renderMarketTable();
    loadAndRenderChart();
  });

  document.getElementById('holdings-list').addEventListener('click', (e) => {
    const btn = e.target.closest('[data-remove-holding]');
    if (!btn) return;
    upsertHolding(btn.dataset.removeHolding, 0);
    renderPortfolioSummary();
  });

  document.getElementById('add-holding-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const coinId = document.getElementById('add-holding-coin').value;
    const amount = parseFloat(document.getElementById('add-holding-amount').value);
    if (Number.isNaN(amount) || amount <= 0) return;
    upsertHolding(coinId, amount);
    document.getElementById('add-holding-amount').value = '';
    renderPortfolioSummary();
  });

  // Converter events
  document.getElementById('conv-amount').addEventListener('input', (e) => {
    const val = parseFloat(e.target.value);
    store.converter.amount = Number.isNaN(val) || val < 0 ? 0 : val;
    renderConverterResult();
  });

  document.getElementById('conv-from').addEventListener('change', (e) => {
    store.converter.from = e.target.value;
    renderConverterResult();
  });

  document.getElementById('conv-to').addEventListener('change', (e) => {
    store.converter.to = e.target.value;
    renderConverterResult();
  });

  document.getElementById('conv-swap-btn').addEventListener('click', () => {
    const prevFrom = store.converter.from;
    store.converter.from = store.converter.to;
    store.converter.to = prevFrom;
    document.getElementById('conv-from').value = store.converter.from;
    document.getElementById('conv-to').value = store.converter.to;
    renderConverterResult();
  });
}

async function init() {
  const fb = await loadFallbackData();
  store.coins = fb.coins || [];
  store.fiatRates = fb.fiatRates || store.fiatRates;

  renderStatusAndFiat();
  renderPortfolioSummary();
  renderMarketTable();
  renderSelectOptions();
  renderConverterResult();
  bindEvents();

  // Fetch live CoinGecko data
  await refreshMarketData();
}

init();
