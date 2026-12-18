import { formatPrice, exportCatalogCsv } from './bomExport.js';
import {
  escapeHtml,
  matchesSearchQuery,
  buildPartSearchText,
  highlightText,
} from './partSearch.js';

/**
 * Renders the searchable, filterable HK IPSC Parts Catalog Explorer
 * powered by real verified J.K. ARMY & Bang Bang Airsoft data (with product photos).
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
      store: 'all',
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
    const q = this.filters.query.trim();
    let list = this.parts.filter((p) => {
      const store = p.store || 'J.K. ARMY';
      if (this.filters.store !== 'all' && store !== this.filters.store) return false;
      if (this.filters.category !== 'all' && p.category !== this.filters.category) return false;
      if (this.filters.brand !== 'all' && p.brand !== this.filters.brand) return false;
      if (this.filters.division === 'standard' && !p.divisions.includes('standard')) return false;
      if (this.filters.division === 'open_only' && !(p.divisions.includes('open') && !p.divisions.includes('standard'))) return false;
      if (this.filters.division === 'kits_only' && p.category !== 'kits') return false;
      if (this.filters.division === 'internals' && p.category !== 'internals') return false;
      if (this.filters.stockOnly && !p.inStock) return false;
      if (q && !matchesSearchQuery(buildPartSearchText(p), q)) return false;
      return true;
    });

    if (this.filters.sort === 'price_asc') {
      list = [...list].sort((a, b) => a.priceUsd - b.priceUsd);
    } else if (this.filters.sort === 'price_desc') {
      list = [...list].sort((a, b) => b.priceUsd - a.priceUsd);
    } else if (this.filters.sort === 'has_image') {
      list = [...list].sort((a, b) => (b.imageUrl ? 1 : 0) - (a.imageUrl ? 1 : 0) || (b.inStock ? 1 : 0) - (a.inStock ? 1 : 0));
    }
    return list;
  }

  render() {
    const currency = this.getCurrency();
    const brandCounts = {};
    const storeCounts = { 'Bang Bang': 0, 'J.K. ARMY': 0 };
    for (const p of this.parts) {
      brandCounts[p.brand] = (brandCounts[p.brand] || 0) + 1;
      const st = p.store || 'J.K. ARMY';
      storeCounts[st] = (storeCounts[st] || 0) + 1;
    }
    const focusBrands = ['Dr. Black', 'Revanchist', 'Hypertek', 'Gunsmith Bros', 'Mechanics Guy'].filter((b) => brandCounts[b] > 0);
    const brands = Array.from(new Set(this.parts.map((p) => p.brand))).sort((a, b) => {
      const fa = focusBrands.indexOf(a);
      const fb = focusBrands.indexOf(b);
      if (fa !== -1 || fb !== -1) {
        if (fa === -1) return 1;
        if (fb === -1) return -1;
        return fa - fb;
      }
      return (brandCounts[b] - brandCounts[a]) || a.localeCompare(b);
    });
    const filtered = this.getFilteredParts();

    const catCounts = {};
    for (const p of this.parts) {
      if (this.filters.store !== 'all' && (p.store || 'J.K. ARMY') !== this.filters.store) continue;
      catCounts[p.category] = (catCounts[p.category] || 0) + 1;
    }

    const activeCatObj = this.categories.find((c) => c.key === this.filters.category);
    const searchPlaceholder = activeCatObj
      ? `搜尋「${activeCatObj.labelZh}」內嘅零件名稱、品牌、顏色、現貨...`
      : '搜尋零件名稱、品牌（如 Dr. Black、Revanchist、Hypertek、Gunsmith Bros、EDGE）...';

    this.container.innerHTML = `
      <div class="catalog-shell">
        <section class="catalog-hero">
          <div>
            <h2>HK IPSC Action Air 合規零件總表（Bang Bang Airsoft × J.K. ARMY 實物驗證）</h2>
            <p>共收錄 <strong>${this.parts.length}</strong> 件 Hi-Capa 2011 實戰改裝件（<strong>Bang Bang Airsoft ${storeCounts['Bang Bang']} 件含實物產品圖</strong> ＋ J.K. ARMY ${storeCounts['J.K. ARMY']} 件），附真實購買連結、HKD/USD 售價與 HKAPSC 組別合規標示。</p>
          </div>
          <div class="catalog-hero-actions">
            <button id="btnExportCatalogCsv" class="btn btn-gold">⬇ 匯出完整 CSV 清單</button>
            <a href="https://www.bangbang.com.hk/zh/search?q=ipsc+hicap&options%5Bprefix%5D=last" target="_blank" rel="noopener" class="btn btn-ghost">Bang Bang IPSC ↗</a>
            <a href="https://shop.jkarmy.com/airsoft-parts/ipsc-race-gun-parts.html" target="_blank" rel="noopener" class="btn btn-ghost">JK Army IPSC ↗</a>
          </div>
        </section>

        <section class="rules-summary-strip">
          <div class="rule-pill-card open">
            <span class="badge badge-open">OPEN 公開組</span>
            <span>允許紅點鏡（C-More / RMR / INF 雙邊橋）、制退器、拇指托、滑套拉柄；彈匣 ≤ 170mm（28 發）</span>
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
          <div class="catalog-search-wrap">
            <span class="part-search-icon" aria-hidden="true">🔍</span>
            <input id="catSearchInput" class="input-search" type="text" autocomplete="off" spellcheck="false" placeholder="${this._esc(searchPlaceholder)}" value="${this._esc(this.filters.query)}" />
            <button id="btnClearCatSearch" type="button" class="part-search-clear ${this.filters.query ? '' : 'hidden'}" title="清除搜尋 (Esc)" aria-label="清除搜尋">✕</button>
          </div>
          <select id="catStoreSelect" class="select-ctrl">
            <option value="all" ${this.filters.store === 'all' ? 'selected' : ''}>全部商店 (${this.parts.length})</option>
            <option value="Bang Bang" ${this.filters.store === 'Bang Bang' ? 'selected' : ''}>🎯 Bang Bang Airsoft (${storeCounts['Bang Bang']})</option>
            <option value="J.K. ARMY" ${this.filters.store === 'J.K. ARMY' ? 'selected' : ''}>🏪 J.K. ARMY (${storeCounts['J.K. ARMY']})</option>
          </select>
          <select id="catBrandSelect" class="select-ctrl">
            <option value="all">全部品牌 (${brands.length})</option>
            ${brands.map((b) => `<option value="${this._esc(b)}" ${this.filters.brand === b ? 'selected' : ''}>${this._esc(b)} (${brandCounts[b] || 0})</option>`).join('')}
          </select>
          <select id="catDivSelect" class="select-ctrl">
            <option value="all" ${this.filters.division === 'all' ? 'selected' : ''}>全部組別</option>
            <option value="kits_only" ${this.filters.division === 'kits_only' ? 'selected' : ''}>🧩 完整套件 / 套裝 Kits Only</option>
            <option value="standard" ${this.filters.division === 'standard' ? 'selected' : ''}>✅ Standard 合規通用件</option>
            <option value="open_only" ${this.filters.division === 'open_only' ? 'selected' : ''}>🏁 Open 公開組專用件</option>
            <option value="internals" ${this.filters.division === 'internals' ? 'selected' : ''}>⚙️ IPSC 內部升級件</option>
          </select>
          <select id="catSortSelect" class="select-ctrl">
            <option value="featured" ${this.filters.sort === 'featured' ? 'selected' : ''}>精選推薦排序</option>
            <option value="has_image" ${this.filters.sort === 'has_image' ? 'selected' : ''}>實物產品圖優先</option>
            <option value="price_asc" ${this.filters.sort === 'price_asc' ? 'selected' : ''}>價錢：由低至高</option>
            <option value="price_desc" ${this.filters.sort === 'price_desc' ? 'selected' : ''}>價錢：由高至低</option>
          </select>
          <label class="checkbox-pill">
            <input id="catStockOnly" type="checkbox" ${this.filters.stockOnly ? 'checked' : ''} />
            <span>只顯示現貨</span>
          </label>
        </section>

        ${focusBrands.length ? `
          <div class="brand-quick-chips">
            <span class="quick-chips-label">重點收錄品牌：</span>
            <button class="chip chip-brand ${this.filters.brand === 'all' ? 'active' : ''}" data-brand="all">全部品牌 (${this.parts.length})</button>
            ${focusBrands.map((b) => `
              <button class="chip chip-brand ${this.filters.brand === b ? 'active' : ''}" data-brand="${this._esc(b)}">
                ⭐ ${this._esc(b)} (${brandCounts[b] || 0})
              </button>
            `).join('')}
          </div>
        ` : ''}

        <div class="category-chips">
          <button class="chip ${this.filters.category === 'all' ? 'active' : ''}" data-cat="all">全部 (${this.filters.store === 'all' ? this.parts.length : (storeCounts[this.filters.store] || 0)})</button>
          ${this.categories.map((c) => `
            <button class="chip ${this.filters.category === c.key ? 'active' : ''}" data-cat="${c.key}">
              ${this._esc(c.labelZh)} (${catCounts[c.key] || 0})
            </button>
          `).join('')}
        </div>

        <div id="catalogResultMeta" class="catalog-result-meta">
          ${this._renderResultMetaHtml(filtered.length, activeCatObj)}
        </div>

        <div id="catalogGrid" class="catalog-grid">
          ${this._renderGridItemsHtml(filtered, currency)}
        </div>
      </div>
    `;

    this._bindEvents();
  }

  _renderResultMetaHtml(count, activeCatObj) {
    const scopeLabel = activeCatObj ? `「${this._esc(activeCatObj.labelZh)}」中` : '';
    return `顯示 ${scopeLabel} <strong>${count}</strong> / ${this.parts.length} 件合規零件`;
  }

  _renderGridItemsHtml(filtered, currency) {
    if (!filtered.length) {
      return `
        <div class="catalog-empty-state">
          <div class="catalog-empty-title">找不到符合目前搜尋或篩選條件嘅零件</div>
          <p class="catalog-empty-sub">可以嘗試縮短關鍵字、切換商店或清除篩選條件。</p>
          <button type="button" id="btnResetCatalogFilters" class="btn btn-primary btn-sm">↺ 重置所有搜尋與篩選</button>
        </div>
      `;
    }
    return filtered.map((p) => this._renderCard(p, currency)).join('');
  }

  _updateResultsOnly() {
    const currency = this.getCurrency();
    const filtered = this.getFilteredParts();
    const activeCatObj = this.categories.find((c) => c.key === this.filters.category);
    const metaEl = this.container.querySelector('#catalogResultMeta');
    if (metaEl) metaEl.innerHTML = this._renderResultMetaHtml(filtered.length, activeCatObj);
    const gridEl = this.container.querySelector('#catalogGrid');
    if (gridEl) {
      gridEl.innerHTML = this._renderGridItemsHtml(filtered, currency);
      this._bindCardActions(gridEl);
    }
  }

  _renderCard(p, currency) {
    const isStd = p.divisions.includes('standard');
    const isInternal = p.category === 'internals';
    const isKit = p.category === 'kits' && !!p.kitSpec;
    const isBangBang = (p.store || 'J.K. ARMY') === 'Bang Bang';
    const finishesHtml = (p.finishes || []).slice(0, 6).map((f) => `<span class="finish-tag">${this._esc(f)}</span>`).join('');
    const thumbHtml = p.imageUrl
      ? `<div class="part-thumb-wrap"><img class="part-thumb" src="${this._esc(p.imageUrl)}" alt="${this._esc(p.name)}" loading="lazy" decoding="async" /></div>`
      : '';
    const kitContentsHtml = isKit
      ? `
        <div class="kit-contents-strip">
          <span class="kit-contents-label">整組內含：</span>
          <div class="kit-slot-pills compact">
            ${(p.kitSpec.includedLabelsZh || []).map((lbl) => `<span class="kit-slot-pill">${this._esc(lbl)}</span>`).join('')}
          </div>
        </div>
      `
      : '';
    return `
      <article class="part-card ${p.imageUrl ? 'has-thumb' : ''} ${isKit ? 'is-kit-card' : ''}">
        ${thumbHtml}
        <div class="part-card-top">
          <div class="part-brand-group">
            <span class="brand-pill">${highlightText(p.brand, this.filters.query)}</span>
            <span class="store-tag ${isBangBang ? 'store-bb' : 'store-jk'}">${isBangBang ? 'Bang Bang' : 'JK Army'}</span>
          </div>
          <div class="part-badges">
            ${isKit ? '<span class="badge badge-kit">🧩 整組套件</span>' : ''}
            <span class="badge badge-open">OPEN</span>
            ${isStd ? '<span class="badge badge-std">STANDARD</span>' : '<span class="badge badge-warn">OPEN ONLY</span>'}
            <span class="badge ${p.inStock ? 'badge-stock' : 'badge-oos'}">${p.inStock ? '現貨' : '暫缺'}</span>
          </div>
        </div>
        <div class="part-cat-line">${this._esc(p.categoryLabelZh)}${isKit ? ` · ${this._esc(p.kitSpec.kitTypeLabelZh)}` : ''}</div>
        <h3 class="part-title">${highlightText(p.name, this.filters.query)}</h3>
        ${kitContentsHtml}
        <div class="part-finishes">${finishesHtml}</div>
        <p class="part-compliance">${this._esc(p.complianceNotes)}</p>
        <div class="part-card-footer">
          <div class="part-price">
            <strong>${formatPrice(p.priceUsd, currency)}</strong>
            <small>${p.priceUsd > 0 ? (currency === 'HKD' ? `US$${p.priceUsd.toFixed(2)}` : `HK$${p.priceHkd}`) : '可套用至 3D 設計預覽'}</small>
          </div>
          <div class="part-actions">
            <button class="btn btn-sm ${isKit ? 'btn-gold' : 'btn-primary'} btn-apply-3d" data-id="${p.id}">
              ${isInternal ? '＋ 加入內改配單' : (isKit ? '🧩 套用整組套件' : '⚡ 套用到 3D')}
            </button>
            <a class="btn btn-sm btn-ghost" href="${this._esc(p.url)}" target="_blank" rel="noopener">${isBangBang ? 'Bang Bang ↗' : 'JK Army ↗'}</a>
          </div>
        </div>
      </article>
    `;
  }

  _bindCardActions(root) {
    root.querySelectorAll('.btn-apply-3d').forEach((btn) => {
      btn.addEventListener('click', () => {
        const part = this.parts.find((p) => p.id === btn.dataset.id);
        if (part && this.onApplyPart) {
          this.onApplyPart(part);
        }
      });
    });

    root.querySelector('#btnResetCatalogFilters')?.addEventListener('click', () => {
      this.filters = {
        query: '',
        store: 'all',
        category: 'all',
        brand: 'all',
        division: 'all',
        stockOnly: false,
        sort: 'featured',
      };
      this.render();
    });
  }

  _bindEvents() {
    const search = this.container.querySelector('#catSearchInput');
    const clearBtn = this.container.querySelector('#btnClearCatSearch');
    if (search) {
      search.addEventListener('input', (e) => {
        this.filters.query = e.target.value;
        clearBtn?.classList.toggle('hidden', !this.filters.query);
        this._updateResultsOnly();
      });
      search.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.filters.query) {
          e.preventDefault();
          this.filters.query = '';
          search.value = '';
          clearBtn?.classList.add('hidden');
          this._updateResultsOnly();
        }
      });
    }
    clearBtn?.addEventListener('click', () => {
      this.filters.query = '';
      if (search) {
        search.value = '';
        search.focus();
      }
      clearBtn.classList.add('hidden');
      this._updateResultsOnly();
    });

    this.container.querySelector('#catStoreSelect')?.addEventListener('change', (e) => {
      this.filters.store = e.target.value;
      this.render();
    });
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

    this.container.querySelectorAll('.chip[data-brand]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.filters.brand = btn.dataset.brand;
        this.render();
      });
    });

    this.container.querySelectorAll('.chip[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.filters.category = btn.dataset.cat;
        this.render();
      });
    });

    this._bindCardActions(this.container);
  }

  _esc(s) {
    return escapeHtml(s);
  }
}
