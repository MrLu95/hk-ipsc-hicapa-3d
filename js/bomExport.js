/**
 * Live Bill of Materials (BOM) matcher, HKD/USD formatter,
 * URL share encoder/decoder, and CSV/JSON exporter.
 */

export const HKD_RATE = 7.8;

export function formatPrice(usd, currency = 'HKD', allowZeroLabel = false) {
  const num = Number(usd || 0);
  if (num <= 0 && !allowZeroLabel) {
    return '暫缺 / 價格待定';
  }
  if (currency === 'USD') {
    return `US$${num.toFixed(2)}`;
  }
  return `HK$${Math.round(num * HKD_RATE).toLocaleString('en-US')}`;
}

/**
 * Find the best matching real JK Army catalog item for a given 3D part slot & styleKey.
 */
export function matchCatalogPart(parts, slot, styleKey, preferredId = null) {
  if (!Array.isArray(parts) || !parts.length) return null;
  if (preferredId) {
    const exact = parts.find((p) => p.id === preferredId);
    if (exact) return exact;
  }
  const slotPool = parts.filter((p) => p.partSlot === slot);
  if (!slotPool.length) return null;
  // Prefer featured flagship SKUs matching the exact styleKey first
  const featuredExact = slotPool.find((p) => p.styleKey === styleKey && p.isFeatured);
  if (featuredExact) return featuredExact;
  const styleMatch = slotPool.find((p) => p.styleKey === styleKey && p.inStock)
    || slotPool.find((p) => p.styleKey === styleKey);
  return styleMatch || slotPool.find((p) => p.isFeatured) || slotPool[0];
}

/**
 * Build the complete live BOM list from current 3D config + selected internal upgrades.
 */
export function buildBomItems(config, parts) {
  const rows = [];
  const sel = config.selectedSkus || {};

  const externalSlots = [
    { label: '滑套 Slide', slot: 'slide', style: config.slideStyle, enabled: true },
    { label: '下身槍架 Frame', slot: 'frame', style: config.frameStyle, enabled: true },
    { label: '握把 Grip', slot: 'grip', style: config.gripStyle, enabled: true },
    { label: '外管 Outer Barrel', slot: 'outerBarrel', style: config.outerBarrel, enabled: true },
    { label: '槍口制退器 Comp', slot: 'compensator', style: config.compensator, enabled: config.compensator !== 'none' },
    { label: '彈匣井 Magwell', slot: 'magwell', style: config.magwell, enabled: config.magwell !== 'none' },
    { label: '扳機 Trigger', slot: 'trigger', style: config.triggerStyle, enabled: true },
    { label: '擊鎚 Hammer', slot: 'hammer', style: config.hammerStyle, enabled: true },
    { label: '虎口保險 Grip Safety', slot: 'gripSafety', style: 'inf_beavertail', enabled: true },
    { label: '拇指保險 Thumb Safety', slot: 'thumbSafety', style: 'ambi_comp', enabled: true },
    {
      label: config.opticMode === 'iron' ? '光纖準星照門 Fiber Sights' : '紅點鏡 / 鏡橋 Optic & Mount',
      slot: config.opticMode === 'iron' ? 'ironSights' : 'optic',
      style: config.opticMode === 'iron' ? 'fiber_optic' : config.opticMode,
      enabled: true,
    },
    { label: '滑套拉柄 Slide Racker', slot: 'slideRacker', style: config.slideRacker, enabled: config.slideRacker !== 'none' },
    { label: '拇指托 Thumb Rest', slot: 'thumbRest', style: config.thumbRest, enabled: config.thumbRest !== 'none' },
    { label: '彈匣 / 底板 Mag & Pad', slot: 'magBasePad', style: config.magBasePad, enabled: true },
  ];

  for (const entry of externalSlots) {
    if (!entry.enabled) continue;
    const part = matchCatalogPart(parts, entry.slot, entry.style, sel[entry.slot]);
    if (part) {
      rows.push({
        group: 'external',
        slotLabel: entry.label,
        part,
      });
    }
  }

  // If Frame-mounted C-More / INF Bridge is selected, also add a Red Dot Sight alongside the Optic Mount if matched item was a mount
  if (config.opticMode === 'cmore_90' || config.opticMode === 'inf_bridge') {
    const existingOptic = rows.find((r) => r.part.partSlot === 'optic');
    if (existingOptic && existingOptic.part.name.toLowerCase().includes('mount')) {
      const reflexDot = parts.find((p) => p.category === 'optics_mounts' && !p.name.toLowerCase().includes('mount') && !p.name.toLowerCase().includes('plate'));
      if (reflexDot) {
        rows.push({
          group: 'external',
          slotLabel: '紅點本體 Reflex Sight',
          part: reflexDot,
        });
      }
    }
  }

  // Checked internal IPSC upgrades
  const internalIds = config.selectedInternals || [];
  for (const id of internalIds) {
    const part = parts.find((p) => p.id === id);
    if (part) {
      rows.push({
        group: 'internal',
        slotLabel: '內部升級 Internal',
        part,
      });
    }
  }

  const totalUsd = rows.reduce((sum, r) => sum + (r.part.priceUsd || 0), 0);
  return {
    rows,
    totalUsd: Math.round(totalUsd * 100) / 100,
    totalHkd: Math.round(totalUsd * HKD_RATE),
  };
}

function downloadBlob(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function csvCell(val) {
  const s = String(val ?? '').replace(/"/g, '""');
  return `"${s}"`;
}

export function exportBomCsv(bom, config) {
  const header = ['部位 Slot', '商店 Store', '品牌 Brand', '零件名稱 Part Name', 'USD', 'HKD', '適用組別 Divisions', '購買連結 URL'];
  const lines = [header.map(csvCell).join(',')];
  for (const row of bom.rows) {
    const p = row.part;
    lines.push([
      row.slotLabel,
      p.store || 'J.K. ARMY',
      p.brand,
      p.name,
      p.priceUsd > 0 ? p.priceUsd.toFixed(2) : 'TBD',
      p.priceHkd > 0 ? p.priceHkd : 'TBD',
      p.divisions.map((d) => d.toUpperCase()).join(' / '),
      p.url,
    ].map(csvCell).join(','));
  }
  lines.push(['TOTAL 總計', '', '', `${bom.rows.length} 件零件 (${config.division.toUpperCase()})`, bom.totalUsd.toFixed(2), bom.totalHkd, '', ''].map(csvCell).join(','));
  downloadBlob('\uFEFF' + lines.join('\n'), `hk-ipsc-hicapa-bom-${config.division}.csv`, 'text/csv;charset=utf-8;');
}

export function exportCatalogCsv(parts) {
  const header = ['ID', '商店 Store', '分類 Category', '品牌 Brand', '零件名稱 Part Name', 'USD', 'HKD', '組別 Divisions', '可選顏色 Finishes', '庫存 Stock', '合規備註 Notes', '商品連結 URL'];
  const lines = [header.map(csvCell).join(',')];
  for (const p of parts) {
    lines.push([
      p.id,
      p.store || 'J.K. ARMY',
      p.categoryLabelZh,
      p.brand,
      p.name,
      p.priceUsd > 0 ? p.priceUsd.toFixed(2) : 'TBD',
      p.priceHkd > 0 ? p.priceHkd : 'TBD',
      p.divisions.map((d) => d.toUpperCase()).join(' / '),
      (p.finishes || []).join('; '),
      p.inStock ? 'In Stock' : 'Out of Stock',
      p.complianceNotes,
      p.url,
    ].map(csvCell).join(','));
  }
  downloadBlob('\uFEFF' + lines.join('\n'), 'hk-ipsc-hicapa-parts-catalog.csv', 'text/csv;charset=utf-8;');
}

export function formatBomPlainText(bom, config, currency = 'HKD') {
  const lines = [
    `=== HK IPSC Hi-Capa 2011 客製化配單 (${config.division.toUpperCase()} / ${config.slideLength}") ===`,
    '',
  ];
  for (const row of bom.rows) {
    const p = row.part;
    lines.push(`• [${row.slotLabel}] ${p.brand} - ${p.name}`);
    lines.push(`  價錢: ${formatPrice(p.priceUsd, currency)} | 連結: ${p.url}`);
  }
  lines.push('');
  lines.push(`總計 (${bom.rows.length} 件): ${formatPrice(bom.totalUsd, currency, true)} (US$${bom.totalUsd.toFixed(2)} / HK$${bom.totalHkd.toLocaleString('en-US')})`);
  return lines.join('\n');
}

export function encodeConfigToHash(config) {
  try {
    const json = JSON.stringify(config);
    const bytes = new TextEncoder().encode(json);
    let bin = '';
    bytes.forEach((b) => { bin += String.fromCharCode(b); });
    return '#build=' + btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  } catch {
    return '';
  }
}

export function decodeConfigFromHash(hash) {
  if (!hash || !hash.startsWith('#build=')) return null;
  try {
    let b64 = hash.slice(7).replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const bin = atob(b64);
    const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
    return JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return null;
  }
}

export function downloadBuildJson(config) {
  downloadBlob(JSON.stringify(config, null, 2), `hk-ipsc-build-${config.division}.json`, 'application/json');
}
