import {
  store,
  COIN_COLORS,
  getCoin,
  convertFromUsd,
  formatFiat,
  formatCompactUsd,
  getPortfolioSummary
} from './store.js';

let priceChartInstance = null;
let allocChartInstance = null;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function renderStatusAndFiat() {
  const badge = document.getElementById('api-status-badge');
  if (store.apiStatus === 'live') {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30';
    badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-emerald-400"></span> Live • CoinGecko`;
  } else if (store.apiStatus === 'loading') {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-cyan-500/15 text-cyan-300 border border-cyan-500/30';
    badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-cyan-400 animate-pulse"></span> Загрузка API...`;
  } else {
    badge.className = 'inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30';
    badge.innerHTML = `<span class="w-2 h-2 rounded-full bg-amber-400"></span> Резервный режим`;
  }

  document.querySelectorAll('[data-fiat]').forEach((btn) => {
    const active = btn.dataset.fiat === store.fiat;
    btn.className = `px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
      active ? 'bg-cyan-500 text-slate-950' : 'text-slate-400 hover:text-white'
    }`;
  });
}

export function renderPortfolioSummary() {
  const summary = getPortfolioSummary();
  document.getElementById('portfolio-total').textContent = formatFiat(summary.totalUsd);

  const pctEl = document.getElementById('portfolio-24h');
  const sign = summary.change24hPct >= 0 ? '+' : '';
  const isUp = summary.change24hPct >= 0;
  pctEl.textContent = `${sign}${summary.change24hPct.toFixed(2)}% (${sign}${formatFiat(summary.change24hUsd)}) за 24ч`;
  pctEl.className = `text-xs font-semibold mt-1 ${isUp ? 'text-emerald-400' : 'text-rose-400'}`;

  const holdingsList = document.getElementById('holdings-list');
  if (summary.holdings.length === 0) {
    holdingsList.innerHTML = `<p class="text-xs text-slate-400 py-4 text-center">Портфель пуст. Добавьте актив ниже.</p>`;
  } else {
    holdingsList.innerHTML = summary.holdings
      .map((h) => {
        const share = summary.totalUsd > 0 ? Math.round((h.valueUsd / summary.totalUsd) * 100) : 0;
        const color = COIN_COLORS[h.id] || '#38bdf8';
        return `
          <div class="flex items-center justify-between gap-3 py-2 border-b border-white/5 last:border-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${color};"></span>
              <div class="min-w-0">
                <div class="text-xs font-bold text-white truncate">${escapeHtml(h.coin.symbol)} <span class="font-normal text-slate-400">(${h.amount})</span></div>
                <div class="text-[11px] text-slate-400">${share}% портфеля</div>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <span class="text-xs font-bold text-white tabular-nums">${formatFiat(h.valueUsd)}</span>
              <button type="button" data-remove-holding="${h.id}" title="Удалить" class="text-slate-500 hover:text-rose-400 text-xs px-1">×</button>
            </div>
          </div>`;
      })
      .join('');
  }

  renderAllocationChart(summary.holdings);
}

function renderAllocationChart(holdings) {
  const canvas = document.getElementById('alloc-chart');
  if (!canvas || typeof Chart === 'undefined') return;

  const labels = holdings.map((h) => h.coin.symbol);
  const data = holdings.map((h) => Number(convertFromUsd(h.valueUsd).toFixed(2)));
  const colors = holdings.map((h) => COIN_COLORS[h.id] || '#38bdf8');

  if (allocChartInstance) {
    allocChartInstance.data.labels = labels;
    allocChartInstance.data.datasets[0].data = data;
    allocChartInstance.data.datasets[0].backgroundColor = colors;
    allocChartInstance.update();
    return;
  }

  allocChartInstance = new Chart(canvas, {
    type: 'doughnut',
    data: {
      labels,
      datasets: [
        {
          data,
          backgroundColor: colors,
          borderWidth: 0,
          hoverOffset: 4
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      cutout: '70%',
      plugins: {
        legend: { display: false }
      }
    }
  });
}

export function renderPriceChart(historyPoints) {
  const coin = getCoin(store.selectedCoinId);
  if (!coin) return;

  document.getElementById('chart-coin-title').textContent = `${coin.name} (${coin.symbol})`;
  document.getElementById('chart-coin-price').textContent = formatFiat(coin.current_price);

  const ch = coin.price_change_percentage_24h || 0;
  const chEl = document.getElementById('chart-coin-change');
  chEl.textContent = `${ch >= 0 ? '+' : ''}${ch.toFixed(2)}%`;
  chEl.className = `px-2 py-0.5 rounded-md text-xs font-bold ${
    ch >= 0 ? 'bg-emerald-500/15 text-emerald-400' : 'bg-rose-500/15 text-rose-400'
  }`;

  document.querySelectorAll('[data-days]').forEach((btn) => {
    const active = Number(btn.dataset.days) === store.chartDays;
    btn.className = `px-3 py-1 rounded-lg text-xs font-semibold transition-colors ${
      active ? 'bg-cyan-500 text-slate-950' : 'bg-white/5 text-slate-400 hover:text-white'
    }`;
  });

  const canvas = document.getElementById('price-chart');
  if (!canvas || typeof Chart === 'undefined' || !historyPoints?.length) return;

  const labels = historyPoints.map(([ts]) => {
    const d = new Date(ts);
    return store.chartDays <= 7
      ? d.toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
      : d.toLocaleDateString('ru-RU', { day: '2-digit', month: 'short' });
  });
  const values = historyPoints.map(([, usd]) => Number(convertFromUsd(usd).toFixed(2)));
  const lineColor = COIN_COLORS[coin.id] || '#06b6d4';

  if (priceChartInstance) {
    priceChartInstance.data.labels = labels;
    priceChartInstance.data.datasets[0].data = values;
    priceChartInstance.data.datasets[0].borderColor = lineColor;
    priceChartInstance.data.datasets[0].backgroundColor = `${lineColor}22`;
    priceChartInstance.update();
    return;
  }

  priceChartInstance = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          data: values,
          borderColor: lineColor,
          backgroundColor: `${lineColor}22`,
          borderWidth: 2.5,
          pointRadius: 0,
          pointHoverRadius: 5,
          fill: true,
          tension: 0.25
        }
      ]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false }
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: { color: '#64748b', maxTicksLimit: 7, font: { size: 11 } }
        },
        y: {
          grid: { color: 'rgba(255,255,255,0.05)' },
          ticks: { color: '#94a3b8', font: { size: 11 } }
        }
      }
    }
  });
}

export function renderMarketTable() {
  const tbody = document.getElementById('market-tbody');
  tbody.innerHTML = store.coins
    .map((c) => {
      const selected = c.id === store.selectedCoinId;
      const ch = c.price_change_percentage_24h || 0;
      const color = COIN_COLORS[c.id] || '#38bdf8';
      return `
        <tr data-select-coin="${c.id}" class="cursor-pointer transition-colors border-b border-white/5 last:border-0 ${
          selected ? 'bg-cyan-500/10' : 'hover:bg-white/[0.03]'
        }">
          <td class="py-3.5 px-4">
            <div class="flex items-center gap-2.5">
              <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background-color: ${color};"></span>
              <div>
                <div class="text-sm font-bold text-white">${escapeHtml(c.symbol)}</div>
                <div class="text-xs text-slate-400">${escapeHtml(c.name)}</div>
              </div>
            </div>
          </td>
          <td class="py-3.5 px-4 text-right text-sm font-semibold text-white tabular-nums">${formatFiat(c.current_price)}</td>
          <td class="py-3.5 px-4 text-right text-xs font-bold tabular-nums ${ch >= 0 ? 'text-emerald-400' : 'text-rose-400'}">
            ${ch >= 0 ? '+' : ''}${ch.toFixed(2)}%
          </td>
          <td class="py-3.5 px-4 text-right text-xs text-slate-400 hidden sm:table-cell tabular-nums">${formatCompactUsd(c.market_cap || 0)}</td>
        </tr>`;
    })
    .join('');
}

export function renderSelectOptions() {
  const holdingSelect = document.getElementById('add-holding-coin');
  const convFrom = document.getElementById('conv-from');
  const convTo = document.getElementById('conv-to');

  const coinOpts = store.coins
    .map((c) => `<option value="${c.id}">${escapeHtml(c.symbol)} — ${escapeHtml(c.name)}</option>`)
    .join('');

  holdingSelect.innerHTML = coinOpts;

  const allCurrencyOpts =
    coinOpts +
    `<option value="USD">USD — Доллар США</option>
     <option value="EUR">EUR — Евро</option>
     <option value="RUB">RUB — Российский рубль</option>`;

  convFrom.innerHTML = allCurrencyOpts;
  convTo.innerHTML = allCurrencyOpts;
  convFrom.value = store.converter.from;
  convTo.value = store.converter.to;
}

export function renderConverterResult() {
  const { amount, from, to } = store.converter;

  function getUsdPriceOf(code) {
    if (code === 'USD' || code === 'EUR' || code === 'RUB') {
      return 1 / (store.fiatRates[code] || 1);
    }
    const coin = getCoin(code);
    return coin ? coin.current_price : 0;
  }

  function getLabelOf(code) {
    if (code === 'USD' || code === 'EUR' || code === 'RUB') return code;
    const coin = getCoin(code);
    return coin ? coin.symbol : code;
  }

  const fromUsd = getUsdPriceOf(from);
  const toUsd = getUsdPriceOf(to);
  const result = toUsd > 0 ? (amount * fromUsd) / toUsd : 0;

  const formatted = result.toLocaleString('ru-RU', {
    minimumFractionDigits: result < 1 ? 4 : 2,
    maximumFractionDigits: result < 1 ? 6 : 2
  });

  document.getElementById('conv-result').textContent = `${formatted} ${getLabelOf(to)}`;
  const unitRate = toUsd > 0 ? fromUsd / toUsd : 0;
  document.getElementById('conv-rate-hint').textContent = `1 ${getLabelOf(from)} = ${unitRate.toLocaleString('ru-RU', {
    maximumFractionDigits: unitRate < 1 ? 6 : 2
  })} ${getLabelOf(to)}`;
}
