/**
 * Shared multi-keyword search, store/stock filtering, and safe highlight helpers
 * for HK IPSC Hi-Capa 2011 3D Studio & Parts Catalog.
 */

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function tokenizeQuery(query) {
  const raw = String(query ?? '').trim().toLowerCase();
  if (!raw) return [];
  return raw.split(/\s+/).filter(Boolean);
}

export function matchesSearchQuery(searchableText, query) {
  const tokens = tokenizeQuery(query);
  if (!tokens.length) return true;
  const hay = String(searchableText ?? '').toLowerCase();
  return tokens.every((tok) => hay.includes(tok));
}

export function buildPartSearchText(part) {
  if (!part) return '';
  const store = part.store || 'J.K. ARMY';
  const stockWords = part.inStock ? '現貨 in stock instock' : '暫缺 out of stock oos';
  const kitText = part.kitSpec
    ? `${part.kitSpec.kitTypeLabelZh || ''} ${(part.kitSpec.includedLabelsZh || []).join(' ')} ${(part.kitSpec.includedSlots || []).join(' ')}`
    : '';
  const divisionsText = (part.divisions || []).join(' ');
  const finishesText = (part.finishes || []).join(' ');
  return [
    part.name,
    part.brand,
    store,
    store === 'J.K. ARMY' ? 'jk army jkarmy' : 'bangbang',
    part.categoryLabelZh,
    part.category,
    part.partSlot,
    part.styleKey,
    finishesText,
    divisionsText,
    part.complianceNotes,
    stockWords,
    kitText,
  ].join(' ');
}

export function filterParts(parts, { query = '', store = 'all', stockOnly = false } = {}) {
  const list = Array.isArray(parts) ? parts : [];
  return list.filter((p) => {
    const partStore = p.store || 'J.K. ARMY';
    if (store && store !== 'all' && partStore !== store) return false;
    if (stockOnly && !p.inStock) return false;
    if (query && !matchesSearchQuery(buildPartSearchText(p), query)) return false;
    return true;
  });
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely escape HTML first, then wrap matching search tokens in <mark class="search-hl">.
 */
export function highlightText(text, query) {
  const raw = String(text ?? '');
  const tokens = Array.from(new Set(tokenizeQuery(query))).sort((a, b) => b.length - a.length);
  if (!tokens.length) return escapeHtml(raw);

  const pattern = new RegExp(`(${tokens.map(escapeRegExp).join('|')})`, 'gi');
  const pieces = raw.split(pattern);
  return pieces
    .map((piece, idx) => (idx % 2 === 1 ? `<mark class="search-hl">${escapeHtml(piece)}</mark>` : escapeHtml(piece)))
    .join('');
}
