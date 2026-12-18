/**
 * HK IPSC Action Air (HKAPSC) Compliance Rules Engine for Hi-Capa 2011
 * Validates Open & Standard divisions including the 225 x 150 x 45 mm Standard Box.
 */

export const STANDARD_BOX = {
  lengthMm: 225,
  heightMm: 150,
  widthMm: 45,
};

export const OPEN_LIMITS = {
  maxMagLengthMm: 170,
  maxStartCapacity: 28,
};

export const STANDARD_LIMITS = {
  maxStartCapacity: 18,
  maxMagExtensionMm: 20,
};

export function computePistolDimensions(config) {
  const is43 = config.slideLength === '4.3';
  let lengthMm = is43 ? 199 : 222;

  if (config.compensator === 'rev_stac') lengthMm += 21;
  else if (config.compensator === 'inf_2port') lengthMm += 26;
  else if (config.compensator === 'revanchist_open') lengthMm += 29;
  else if (config.compensator === 'limcat_3port') lengthMm += 36;
  else if (config.outerBarrel === 'threaded') lengthMm += 7;

  // Height from top of sights/optic to bottom of magazine base pad
  let heightMm = 136;
  if (config.magBasePad === 'standard_pad') heightMm += 5;       // 141mm
  else if (config.magBasePad === 'extended_plus2') heightMm += 12; // 148mm (fits 150mm box)
  else if (config.magBasePad === 'open_170mm') heightMm += 34;     // 170mm (Open only)

  if (config.opticMode === 'rmr_slide') heightMm += 22;
  else if (config.opticMode === 'cmore_90' || config.opticMode === 'inf_bridge') heightMm += 30;

  // Width (across widest external feature: safeties / magwell / thumb rest / racker)
  let widthMm = 38; // Hi-Capa ambi safety baseline
  if (config.magwell === 'inf_slim') widthMm = Math.max(widthMm, 40);
  else if (config.magwell === 'drblack_type_c') widthMm = Math.max(widthMm, 41.5);
  else if (config.magwell === 'comp_2011') widthMm = Math.max(widthMm, 43);
  else if (config.magwell === 'am_huge_inf') widthMm = Math.max(widthMm, 44.5);

  if (config.opticMode === 'cmore_90' || config.opticMode === 'inf_bridge') widthMm = Math.max(widthMm, 52);
  if (config.thumbRest !== 'none') widthMm += 13;
  if (config.slideRacker !== 'none') widthMm += 15;

  const fitsBox =
    lengthMm <= STANDARD_BOX.lengthMm &&
    heightMm <= STANDARD_BOX.heightMm &&
    widthMm <= STANDARD_BOX.widthMm;

  return {
    lengthMm: Math.round(lengthMm * 10) / 10,
    heightMm: Math.round(heightMm * 10) / 10,
    widthMm: Math.round(widthMm * 10) / 10,
    fitsBox,
  };
}

export function evaluateBuild(config) {
  const division = config.division || 'open';
  const dims = computePistolDimensions(config);
  const violations = [];
  const warnings = [];
  const highlights = [];

  if (division === 'standard') {
    if (config.opticMode !== 'iron') {
      violations.push({
        code: 'NO_OPTICS_IN_STANDARD',
        part: 'opticMode',
        titleZh: 'Standard 組別禁止光學紅點鏡',
        detailZh: '請切換回「光纖機械準星照門 (Iron / Fiber Sights)」，或改選 Open 組別。',
      });
    }

    if (config.compensator !== 'none') {
      violations.push({
        code: 'NO_COMP_IN_STANDARD',
        part: 'compensator',
        titleZh: 'Standard 組別禁止外掛槍口制退器 (Compensator)',
        detailZh: 'Standard 組不可加裝超出槍口之制退器，請移除制退器。',
      });
    }

    if (config.thumbRest !== 'none') {
      violations.push({
        code: 'NO_THUMBREST_IN_STANDARD',
        part: 'thumbRest',
        titleZh: 'Standard 組別禁止外凸拇指托 (Thumb Rest)',
        detailZh: 'Gas Pedal / Thumb Rest 會導致寬度超出 45mm 盒規，請移除。',
      });
    }

    if (config.slideRacker !== 'none') {
      violations.push({
        code: 'NO_RACKER_IN_STANDARD',
        part: 'slideRacker',
        titleZh: 'Standard 組別禁止外凸滑套拉柄 (Slide Racker)',
        detailZh: '外凸式拉柄會超出 45mm 測試盒寬度限制，請移除。',
      });
    }

    if (config.magBasePad === 'open_170mm') {
      violations.push({
        code: 'MAG_TOO_LONG_STANDARD',
        part: 'magBasePad',
        titleZh: '170mm 加長彈匣超出 Standard 盒高',
        detailZh: 'Standard 彈匣連底板須放入 150mm 高測試盒且下凸不超 20mm（起射上限 18 發）。',
      });
    }

    if (dims.lengthMm > STANDARD_BOX.lengthMm) {
      violations.push({
        code: 'BOX_LENGTH_EXCEEDED',
        part: 'outerBarrel',
        titleZh: `全槍長度 ${dims.lengthMm}mm 超出 Standard 225mm 盒規`,
        detailZh: '如使用 5.1" 滑套配凸出外螺紋管，建議改為平口外管或 4.3" 配置。',
      });
    }

    if (dims.heightMm > STANDARD_BOX.heightMm && config.magBasePad !== 'open_170mm' && config.opticMode === 'iron') {
      violations.push({
        code: 'BOX_HEIGHT_EXCEEDED',
        part: 'magBasePad',
        titleZh: `全槍高度 ${dims.heightMm}mm 超出 Standard 150mm 盒規`,
        detailZh: '請更換較薄之標準彈匣底板。',
      });
    }

    if (dims.widthMm > STANDARD_BOX.widthMm && config.thumbRest === 'none' && config.slideRacker === 'none') {
      violations.push({
        code: 'BOX_WIDTH_EXCEEDED',
        part: 'magwell',
        titleZh: `全槍寬度 ${dims.widthMm}mm 超出 Standard 45mm 盒規`,
        detailZh: '建議改用較修身嘅 Magwell。',
      });
    }

    if (config.slideStyle === 'split_naviara' || config.slideStyle === 'limcat_open') {
      warnings.push({
        code: 'SLIDE_PORT_WARNING',
        titleZh: '滑套開孔提示',
        detailZh: 'Open 賽車滑套如含整合式氣口開孔，賽前檢錄須確認符合當地 HKAPSC Standard 滑套外觀要求。',
      });
    }

    highlights.push(dims.fitsBox ? '盒規 225×150×45mm PASS' : '超出 225×150×45mm 盒規');
    highlights.push('起射上限 18 發');
    highlights.push('僅限機械／光纖瞄具');
  } else {
    // Open Division
    if (config.opticMode === 'iron') {
      warnings.push({
        code: 'OPEN_TIP_OPTIC',
        titleZh: 'Open 組別建議加裝紅點瞄準鏡',
        detailZh: 'Open 公開組最大優勢係 C-More 90° 槍架鏡或 RMR 滑套紅點，大幅提升目標切換速度！',
      });
    }
    if (config.compensator === 'none') {
      warnings.push({
        code: 'OPEN_TIP_COMP',
        titleZh: 'Open 組別可選配槍口制退器',
        detailZh: '可加裝 Infinity / Limcat 制退器打造正宗 HK IPSC Open Race Gun 外型。',
      });
    }
    highlights.push('無槍盒尺寸上限');
    highlights.push('彈匣 ≤ 170mm（起射 28 發）');
    highlights.push('允許紅點 / 制退器 / 拇指托');
  }

  return {
    division,
    divisionLabelZh: division === 'open' ? 'Open 公開組' : 'Standard 標準組',
    isLegal: violations.length === 0,
    dimensions: dims,
    violations,
    warnings,
    highlights,
  };
}

export function autoFixConfigForDivision(config, targetDivision, activeKit = null) {
  const next = {
    ...config,
    division: targetDivision,
    selectedSkus: { ...(config.selectedSkus || {}) },
  };
  if (targetDivision === 'standard') {
    if (activeKit && !activeKit.divisions?.includes('standard')) {
      next.activeKitId = null;
      delete next.selectedSkus.kit;
    }
    next.opticMode = 'iron';
    next.compensator = 'none';
    next.thumbRest = 'none';
    next.slideRacker = 'none';
    if (next.magBasePad === 'open_170mm') {
      next.magBasePad = 'standard_pad';
    }
    if (next.slideLength === '5.1' && next.outerBarrel === 'threaded') {
      next.outerBarrel = 'fluted';
    }
    if (next.slideStyle === 'limcat_open') {
      next.slideStyle = 'edge_mega';
    }
  } else {
    if (next.opticMode === 'iron') next.opticMode = 'cmore_90';
    if (next.compensator === 'none') next.compensator = 'limcat_3port';
    if (next.slideRacker === 'none') next.slideRacker = 'zig_racker';
    if (next.thumbRest === 'none') next.thumbRest = 'rev_adjustable';
  }
  return next;
}
