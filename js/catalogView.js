import { formatPrice, exportCatalogCsv } from './bomExport.js';

/**
 * Renders the searchable, filterable HK IPSC Parts Catalog Explorer
 * powered by real verified shop.jkarmy.com data.
 */

export class CatalogViewController {
  constructor(container, { onApplyPart, getCurrency }) {
    this.container = container;
    this.onApplyPart = onApplyPart;
    this.getCurrency = getCurrency;
    this.parts = [];
    this.categories = [];
    this.filters = {
      query: '',
      category: 'all',
      brand: 'all',
      division: 'all',
      stockOnly: false,
      sort: 'featured',
    };
  }

  setData(catalogPayload) {
    this.parts = catalogPayload.parts || [];
    this.categories = catalogPayload.categories || [];
    this.render();
  }

  getFilteredParts() {
    const q = this.filters.query.trim().toLowerCase();
    let list = this.parts.filter((p) => {
      if (this.filters.category !== 'all' && p.category !== this.filters.category) return false;
      if (this.filters.brand !== 'all' && p.brand !== this.filters.brand) return false;
      if (this.filters.division === 'standard' && !p.divisions.includes('standard')) return false;
      if (this.filters.division === 'open_only' && !(p.divisions.includes('open') && !p.divisions.includes('standard'))) return false;
      if (this.filters.division === 'internals' && p.category !== 'internals') return false;
      if (this.filters.stockOnly && !p.inStock) return false;
      if (q) {
        const hay = `${p.name} ${p.brand} ${p.categoryLabelZh} ${(p.finishes || []).join(' ')} ${p.complianceNotes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (this.filters.sort === 'price_asc') {
      list = [...list].sort((a, b) => a.priceUsd - b.priceUsd);
    } else if (this.filters.sort === 'price_desc') {
      list = [...list].sort((a, b) => b.priceUsd - a.priceUsd);
    }
    return list;
  }

  render() {
    const currency = this.getCurrency();
    const brands = Array.from(new Set(this.parts.map((p) => p.brand))).sort();
    const filtered = this.getFilteredParts();

    const catCounts = {};
    for (const p of this.parts) {
      catCounts[p.category] = (catCounts[p.category] || 0) + 1;
    }

    this.container.innerHTML = `
      <div class="catalog-shell">
        <section class="catalog-hero">
          <div>
            <h2>HK IPSC Action Air 合規零件總表（J.K. ARMY 實物驗證）</h2>
            <p>收錄 <strong>${this.parts.length}</strong> 件精選 Hi-Capa 2011 實戰改裝件與內部件，全部附有真實 <code>shop.jkarmy.com</code> 連結、即時 HKD/USD 價錢與 HKAPSC 組別合規標示。</p>
          </div>
          <div class="catalog-hero-actions">
            <button id="btnExportCatalogCsv" class="btn btn-gold">⬇ 匯出完整 CSV 清單</button>
            <a href="https://shop.jkarmy.com/airsoft-parts/ipsc-race-gun-parts.html" target="_blank" rel="noopener" class="btn btn-ghost">前往 JK Army IPSC 全區 ↗</a>
          </div>
        </section>

        <section class="rules-summary-strip">
          <div class="rule-pill-card open">
            <span class="badge badge-open">OPEN 公開組</span>
            <span>允許紅點鏡（C-More / RMR）、制退器、拇指托、滑套拉柄；彈匣 ≤ 170mm（28 發）</span>
          </div>
          <div class="rule-pill-card standard">
            <span class="badge badge-std">STANDARD 標準組</span>
            <span>須入 <strong>225×150×45mm</strong> 測試盒；禁紅點／禁制退器／禁拇指托；起射上限 18 發</span>
          </div>
          <div class="rule-pill-card info">
            <span class="badge badge-info">CLASSIC / PRODUCTION 提示</span>
            <span>Hi-Capa 屬雙排單動 (SAO)，不可用於 Classic（單排 1911）及 Production（須原廠批准 DA/SA）</span>
          </div>
        </section>

        <section class="catalog-toolbar">
          <input id="catSearchInput" class="input-search" type="search" placeholder="搜尋零件名稱、品牌（如 Gunsmith Bros、EDGE、CTM、CowCow、C-More）..." value="${this._esc(this.filters.query)}" />
          <select id="catBrandSelect" class="select-ctrl">
            <option value="all">全部品牌 (${brands.length})</option>
            ${brands.map((b) => `<option value="${this._esc(b)}" ${this.filters.brand === b ? 'selected' : ''}>${this._esc(b)}</option>`).join('')}
          </select>
          <select id="catDivSelect" class="select-ctrl">
            <option value="all" ${this.filters.division === 'all' ? 'selected' : ''}>全部組別</option>
            <option value="standard" ${this.filters.division === 'standard' ? 'selected' : ''}>✅ Standard 合規通用件</option>
            <option value="open_only" ${this.filters.division === 'open_only' ? 'selected' : ''}>🏁 Open 公開組專用件</option>
            <option value="internals" ${this.filters.division === 'internals' ? 'selected' : ''}>⚙️ IPSC 內部升級件</option>
          </select>
          <select id="catSortSelect" class="select-ctrl">
            <option value="featured" ${this.filters.sort === 'featured' ? 'selected' : ''}>精選推薦排序</option>
            <option value="price_asc" ${this.filters.sort === 'price_asc' ? 'selected' : ''}>價錢：由低至高</option>
            <option value="price_desc" ${this.filters.sort === 'price_desc' ? 'selected' : ''}>價錢：由高至低</option>
          </select>
          <label class="checkbox-pill">
            <input id="catStockOnly" type="checkbox" ${this.filters.stockOnly ? 'checked' : ''} />
            <span>只顯示現貨</span>
          </label>
        </section>

        <div class="category-chips">
          <button class="chip ${this.filters.category === 'all' ? 'active' : ''}" data-cat="all">全部 (${this.parts.length})</button>
          ${this.categories.map((c) => `
            <button class="chip ${this.filters.category === c.key ? 'active' : ''}" data-cat="${c.key}">
              ${this._esc(c.labelZh)} (${catCounts[c.key] || 0})
            </button>
          `).join('')}
        </div>

        <div class="catalog-result-meta">
          顯示 <strong>${filtered.length}</strong> / ${this.parts.length} 件合規零件
        </div>

        <div class="catalog-grid">
          ${filtered.map((p) => this._renderCard(p, currency)).join('')}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderCard(p, currency) {
    const isStd = p.divisions.includes('standard');
    const isInternal = p.category === 'internals';
    const finishesHtml = (p.finishes || []).slice(0, 6).map((f) => `<span class="finish-tag">${this._esc(f)}</span>`).join('');
    return `
      <article class="part-card">
        <div class="part-card-top">
          <span class="brand-pill">${this._esc(p.brand)}</span>
          <div class="part-badges">
            <span class="badge badge-open">OPEN</span>
            ${isStd ? '<span class="badge badge-std">STANDARD</span>' : '<span class="badge badge-warn">OPEN ONLY</span>'}
            <span class="badge ${p.inStock ? 'badge-stock' : 'badge-oos'}">${p.inStock ? '現貨' : '暫缺'}</span>
          </div>
        </div>
        <div class="part-cat-line">${this._esc(p.categoryLabelZh)}</div>
        <h3 class="part-title">${this._esc(p.name)}</h3>
        <div class="part-finishes">${finishesHtml}</div>
        <p class="part-compliance">${this._esc(p.complianceNotes)}</p>
        <div class="part-card-footer">
          <div class="part-price">
            <strong>${formatPrice(p.priceUsd, currency)}</strong>
            <small>${currency === 'HKD' ? `US$${p.priceUsd.toFixed(2)}` : `HK$${p.priceHkd}`}</small>
          </div>
          <div class="part-actions">
            <button class="btn btn-sm btn-primary btn-apply-3d" data-id="${p.id}">
              ${isInternal ? '＋ 加入內改配單' : '⚡ 套用到 3D'}
            </button>
            <a class="btn btn-sm btn-ghost" href="${this._esc(p.url)}" target="_blank" rel="noopener">JK Army ↗</a>
          </div>
        </div>
      </article>
    `;
  }

  _bindEvents() {
    const search = this.container.querySelector('#catSearchInput');
    if (search) {
      search.addEventListener('input', (e) => {
        this.filters.query = e.target.value;
        this.render();
        const next = this.container.querySelector('#catSearchInput');
        if (next) {
          next.focus();
          next.setSelectionRange(next.value.length, next.value.length);
        }
      });
    }

    this.container.querySelector('#catBrandSelect')?.addEventListener('change', (e) => {
      this.filters.brand = e.target.value;
      this.render();
    });
    this.container.querySelector('#catDivSelect')?.addEventListener('change', (e) => {
      this.filters.division = e.target.value;
      this.render();
    });
    this.container.querySelector('#catSortSelect')?.addEventListener('change', (e) => {
      this.filters.sort = e.target.value;
      this.render();
    });
    this.container.querySelector('#catStockOnly')?.addEventListener('change', (e) => {
      this.filters.stockOnly = e.target.checked;
      this.render();
    });
    this.container.querySelector('#btnExportCatalogCsv')?.addEventListener('click', () => {
      exportCatalogCsv(this.getFilteredParts());
    });

    this.container.querySelectorAll('.chip[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.filters.category = btn.dataset.cat;
        this.render();
      });
    });

    this.container.querySelectorAll('.btn-apply-3d').forEach((btn) => {
      btn.addEventListener('click', () => {
        const part = this.parts.find((p) => p.id === btn.dataset.id);
        if (part && this.onApplyPart) {
          this.onApplyPart(part);
        }
      });
    });
  }

  _esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
