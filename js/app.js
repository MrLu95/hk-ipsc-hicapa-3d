import { PistolStudio3D } from './scene3d.js';
import { FINISH_PRESETS, mapJkColorToFinishId } from './materials.js';
import { evaluateBuild, autoFixConfigForDivision } from './ipscRules.js';
import {
  buildBomItems,
  formatPrice,
  matchCatalogPart,
  exportBomCsv,
  formatBomPlainText,
  encodeConfigToHash,
  decodeConfigFromHash,
  downloadBuildJson,
} from './bomExport.js';
import { CatalogViewController } from './catalogView.js';

/**
 * Main Application Controller for HK IPSC Hi-Capa 2011 3D Studio
 */

const PRESET_BUILDS = [
  {
    id: 'open_limcat_gold',
    label: '🏆 Limcat RazorCat Open',
    config: {
      division: 'open',
      slideLength: '5.1',
      slideStyle: 'limcat_open',
      frameStyle: 'full_51',
      gripStyle: 'limcat_checkered',
      outerBarrel: 'fluted',
      compensator: 'limcat_3port',
      magwell: 'am_huge_inf',
      triggerStyle: 'skeleton_curved',
      hammerStyle: 'inf_ring',
      opticMode: 'cmore_90',
      fiberColor: 'green',
      slideRacker: 'zig_racker',
      thumbRest: 'rev_adjustable',
      magBasePad: 'standard_pad',
      twoTone: { slide: true, frame: true },
      finishes: {
        slide: { finishId: 'matte_black' },
        slideAccent: { finishId: 'brushed_silver' },
        frame: { finishId: 'gunmetal_grey' },
        frameAccent: { finishId: 'tin_gold' },
        grip: { finishId: 'matte_black' },
        gripInsert: { finishId: 'tin_gold' },
        outerBarrel: { finishId: 'brushed_silver' },
        compensator: { finishId: 'brushed_silver' },
        magwell: { finishId: 'brushed_silver' },
        trigger: { finishId: 'tin_gold' },
        hammer: { finishId: 'brushed_silver' },
        safeties: { finishId: 'brushed_silver' },
        opticMount: { finishId: 'brushed_silver' },
        redDot: { finishId: 'matte_black' },
        slideRacker: { finishId: 'gunmetal_grey' },
        thumbRest: { finishId: 'gunmetal_grey' },
        magBasePad: { finishId: 'tin_gold' },
      },
      selectedSkus: {},
      selectedInternals: [],
    },
  },
  {
    id: 'open_naviara_purple',
    label: '⚡ Naviara 紫銀分體',
    config: {
      division: 'open',
      slideLength: '5.1',
      slideStyle: 'split_naviara',
      frameStyle: 'ctm_xfire',
      gripStyle: 'cnc_vulcan',
      outerBarrel: 'rainbow_fluted',
      compensator: 'revanchist_open',
      magwell: 'comp_2011',
      triggerStyle: 'flat_type_l',
      hammerStyle: 'tiger_skeleton',
      opticMode: 'rmr_slide',
      fiberColor: 'green',
      slideRacker: 'tall_boy',
      thumbRest: 'keke_pear',
      magBasePad: 'open_170mm',
      twoTone: { slide: true, frame: true },
      finishes: {
        slide: { finishId: 'anodized_purple' },
        slideAccent: { finishId: 'brushed_silver' },
        frame: { finishId: 'brushed_silver' },
        frameAccent: { finishId: 'anodized_purple' },
        grip: { finishId: 'gunmetal_grey' },
        gripInsert: { finishId: 'anodized_purple' },
        outerBarrel: { finishId: 'rainbow_oil' },
        compensator: { finishId: 'anodized_purple' },
        magwell: { finishId: 'anodized_purple' },
        trigger: { finishId: 'anodized_purple' },
        hammer: { finishId: 'brushed_silver' },
        safeties: { finishId: 'brushed_silver' },
        opticMount: { finishId: 'anodized_purple' },
        redDot: { finishId: 'gloss_black' },
        slideRacker: { finishId: 'anodized_purple' },
        thumbRest: { finishId: 'anodized_purple' },
        magBasePad: { finishId: 'anodized_purple' },
      },
      selectedSkus: {},
      selectedInternals: [],
    },
  },
  {
    id: 'std_51_twotone',
    label: '🎯 Standard 5.1 銀黑',
    config: {
      division: 'standard',
      slideLength: '5.1',
      slideStyle: 'gsb_2k11',
      frameStyle: 'full_51',
      gripStyle: 'gsb_nexus',
      outerBarrel: 'fluted',
      compensator: 'none',
      magwell: 'comp_2011',
      triggerStyle: 'skeleton_curved',
      hammerStyle: 'inf_ring',
      opticMode: 'iron',
      fiberColor: 'green',
      slideRacker: 'none',
      thumbRest: 'none',
      magBasePad: 'standard_pad',
      twoTone: { slide: true, frame: false },
      finishes: {
        slide: { finishId: 'brushed_silver' },
        slideAccent: { finishId: 'gloss_black' },
        frame: { finishId: 'brushed_silver' },
        frameAccent: { finishId: 'gloss_black' },
        grip: { finishId: 'matte_black' },
        gripInsert: { finishId: 'anodized_blue' },
        outerBarrel: { finishId: 'tin_gold' },
        compensator: { finishId: 'brushed_silver' },
        magwell: { finishId: 'brushed_silver' },
        trigger: { finishId: 'brushed_silver' },
        hammer: { finishId: 'brushed_silver' },
        safeties: { finishId: 'brushed_silver' },
        opticMount: { finishId: 'brushed_silver' },
        redDot: { finishId: 'matte_black' },
        slideRacker: { finishId: 'brushed_silver' },
        thumbRest: { finishId: 'brushed_silver' },
        magBasePad: { finishId: 'anodized_blue' },
      },
      selectedSkus: {},
      selectedInternals: [],
    },
  },
  {
    id: 'std_43_redblack',
    label: '🔥 Standard 4.3 紅黑',
    config: {
      division: 'standard',
      slideLength: '4.3',
      slideStyle: 'edge_shield_hex',
      frameStyle: 'tactical_39',
      gripStyle: 'staccato_master',
      outerBarrel: 'hexcut',
      compensator: 'none',
      magwell: 'drblack_type_c',
      triggerStyle: 'rev_type_h',
      hammerStyle: 'drblack_anvil',
      opticMode: 'iron',
      fiberColor: 'red',
      slideRacker: 'none',
      thumbRest: 'none',
      magBasePad: 'extended_plus2',
      twoTone: { slide: true, frame: false },
      finishes: {
        slide: { finishId: 'anodized_red' },
        slideAccent: { finishId: 'gloss_black' },
        frame: { finishId: 'matte_black' },
        frameAccent: { finishId: 'anodized_red' },
        grip: { finishId: 'matte_black' },
        gripInsert: { finishId: 'anodized_red' },
        outerBarrel: { finishId: 'tin_gold' },
        compensator: { finishId: 'matte_black' },
        magwell: { finishId: 'anodized_red' },
        trigger: { finishId: 'anodized_red' },
        hammer: { finishId: 'gloss_black' },
        safeties: { finishId: 'gloss_black' },
        opticMount: { finishId: 'anodized_red' },
        redDot: { finishId: 'matte_black' },
        slideRacker: { finishId: 'anodized_red' },
        thumbRest: { finishId: 'anodized_red' },
        magBasePad: { finishId: 'anodized_red' },
      },
      selectedSkus: {},
      selectedInternals: [],
    },
  },
  {
    id: 'open_drblack_skeleton',
    label: '💎 Dr. Black 藍銀鏤空',
    config: {
      division: 'open',
      slideLength: '5.1',
      slideStyle: 'drblack_type_y',
      frameStyle: 'drblack_skeleton',
      gripStyle: 'drblack_skeleton',
      outerBarrel: 'tornado',
      compensator: 'rev_stac',
      magwell: 'drblack_type_c',
      triggerStyle: 'rev_type_h',
      hammerStyle: 'drblack_anvil',
      opticMode: 'inf_bridge',
      fiberColor: 'green',
      slideRacker: 'zig_racker',
      thumbRest: 'rev_ts_pedal',
      magBasePad: 'standard_pad',
      twoTone: { slide: true, frame: true },
      finishes: {
        slide: { finishId: 'copper_bronze' },
        slideAccent: { finishId: 'gunmetal_grey' },
        frame: { finishId: 'anodized_blue' },
        frameAccent: { finishId: 'brushed_silver' },
        grip: { finishId: 'matte_black' },
        gripInsert: { finishId: 'anodized_blue' },
        outerBarrel: { finishId: 'gloss_black' },
        compensator: { finishId: 'matte_black' },
        magwell: { finishId: 'matte_black' },
        trigger: { finishId: 'anodized_blue' },
        hammer: { finishId: 'gloss_black' },
        safeties: { finishId: 'anodized_blue' },
        opticMount: { finishId: 'matte_black' },
        redDot: { finishId: 'matte_black' },
        slideRacker: { finishId: 'anodized_blue' },
        thumbRest: { finishId: 'matte_black' },
        magBasePad: { finishId: 'anodized_blue' },
      },
      selectedSkus: {},
      selectedInternals: [],
    },
  },
];

// Normalize preset barrel key
PRESET_BUILDS[1].config.outerBarrel = 'fluted';

const PART_TABS = [
  { id: 'slide',       label: '滑套 Slide',      finishKey: 'slide',       accentKey: 'slideAccent', twoToneKey: 'slide', slot: 'slide',       configKey: 'slideStyle' },
  { id: 'frame',       label: '槍架 Frame',      finishKey: 'frame',       accentKey: 'frameAccent', twoToneKey: 'frame', slot: 'frame',       configKey: 'frameStyle' },
  { id: 'grip',        label: '握把 Grip',       finishKey: 'grip',        accentKey: 'gripInsert',  twoToneKey: null,    slot: 'grip',        configKey: 'gripStyle' },
  { id: 'outerBarrel', label: '外管 Barrel',     finishKey: 'outerBarrel', accentKey: null,          twoToneKey: null,    slot: 'outerBarrel', configKey: 'outerBarrel' },
  { id: 'compensator', label: '制退器 Comp',     finishKey: 'compensator', accentKey: null,          twoToneKey: null,    slot: 'compensator', configKey: 'compensator' },
  { id: 'magwell',     label: '彈匣井 Magwell',  finishKey: 'magwell',     accentKey: null,          twoToneKey: null,    slot: 'magwell',     configKey: 'magwell' },
  { id: 'optic',       label: '瞄具 / 紅點',     finishKey: 'opticMount',  accentKey: 'redDot',      twoToneKey: null,    slot: 'optic',       configKey: 'opticMode' },
  { id: 'trigger',     label: '扳機 Trigger',    finishKey: 'trigger',     accentKey: null,          twoToneKey: null,    slot: 'trigger',     configKey: 'triggerStyle' },
  { id: 'hammer',      label: '擊鎚與保險',      finishKey: 'hammer',      accentKey: 'safeties',    twoToneKey: null,    slot: 'hammer',      configKey: 'hammerStyle' },
  { id: 'controls',    label: '拉柄 / 拇指托',   finishKey: 'slideRacker', accentKey: 'thumbRest',   twoToneKey: null,    slot: 'controls',    configKey: 'slideRacker' },
  { id: 'magBasePad',  label: '彈匣底板 Mag',    finishKey: 'magBasePad',  accentKey: null,          twoToneKey: null,    slot: 'magBasePad',  configKey: 'magBasePad' },
];

const STYLE_OPTIONS = {
  slide: [
    { key: 'drblack_type_y',         name: 'Dr. Black Type-Y 終極鏤空 CNC 滑套', desc: '前後多段桁架全通鏤空＋三道立體橋肋，超輕高速往復（Bang Bang 實物塑型）' },
    { key: 'hypertek_sight_tracker', name: 'Hypertek SV Sight Tracker 5.1', desc: '無縫內嵌式前段準星島 (Sight Tracker)＋前後魚鱗防滑紋（Standard / Open 皆宜）' },
    { key: 'edge_shield_hex',        name: 'EDGE Custom Shield 蜂巢六角滑套', desc: '前段側壁與頂部全通蜂巢六角鏤空＋尾部六角防滑紋（Standard / Open 皆宜）' },
    { key: 'limcat_open',            name: '5KU / Revanchist Limcat Saber Cat', desc: '四道斜向排氣孔配雙 3+3 尾槽 Open 頂級名槍造型' },
    { key: 'edge_mega',              name: 'EDGE MEGA 鏤空比賽滑套', desc: '雙斜角大減重窗，極速循環，Open / Standard 皆宜' },
    { key: 'gsb_2k11',               name: 'Gunsmith Bros Kimber 2K11 / SV Standard', desc: '俐落立體倒角配直切防滑紋，經典 2011 實戰外型' },
    { key: 'split_naviara',          name: 'CTM NAVIARA / Flatline 分體滑套', desc: '固定前段＋超輕後段往復，極致低後座力 Open 神器' },
    { key: 'lacapa_hyper',           name: 'LA Capa Hyper 菱格開孔', desc: 'T6 鋁合金三段菱形減重孔，賽車視覺焦點' },
  ],
  frame: [
    { key: 'drblack_skeleton', name: 'Dr. Black CNC 鏤空戰術下身槍架', desc: '四道斜角平行四邊形減重窗配立體倒角導軌（Bang Bang 實物塑型）' },
    { key: 'full_51',          name: 'EDGE / AM 5.1 全包覆下身', desc: 'Full Dust Cover 增加前部配重，抑揚槍口跳動' },
    { key: 'tactical_39',      name: 'Gunsmith Bros / EDGE 3.9" 戰術導軌', desc: '短身下導軌設計，靈活輕巧，4.3 / 5.1 皆合適' },
    { key: 'ctm_xfire',        name: 'CTM CNC X-Fire 鏤空輕量架', desc: '三槽斜切輕量化競賽下身，現代 Open 賽槍首選' },
  ],
  grip: [
    { key: 'drblack_skeleton',  name: 'Dr. Black Type-A 幾何鏤空 CNC 鋁握把', desc: '立體三角桁架穿透鏤空結構，極致輕量配雙重高切護弓（Bang Bang 實物塑型）' },
    { key: 'staccato_master',   name: 'EMG Staccato 2011 Master 星徽握把', desc: '粗粒防滑紋配標誌性五角星徽章與滑順拇指釋放凹槽（Bang Bang 實物塑型）' },
    { key: 'limcat_checkered',  name: 'Limcat RazorCat 25-LPI 細格紋鋁握把', desc: '全包覆 25-LPI 細菱格止滑紋、中央圓形浮雕徽章、雙重高切護弓' },
    { key: 'limcat_cnc',        name: 'Gunsmith Bros Limcat 三角星格鋁握把', desc: '全 CNC 三角星結防滑紋、圓環螺絲座、雙重高切護弓配 25-LPI 菱格背片' },
    { key: 'gsb_nexus',         name: 'Gunsmith Bros INF NEXUS 鋁握把', desc: 'CNC 鋁身配獨立止滑砂紙貼片（可獨立自訂砂紙色）' },
    { key: 'cnc_vulcan',        name: 'Gunsmith Bros VULCAN CNC 鋁握把', desc: '球面凹點防滑紋＋精雕鋁合金紮實手感' },
    { key: 'stippled_treebark', name: 'J.K. ARMY Tree Bark 樹皮止滑握把', desc: '純手工樹皮燒點紋理，雙重高切護弓，輕量極致防滑' },
    { key: 'polymer_classic',   name: 'Guarder / Novritsch 強化尼龍 2011 握把', desc: '高性價比輕量化握把，標準 2011 比賽輪廓' },
  ],
  outerBarrel: [
    { key: 'hexcut',   name: 'LA Capa Customs 5.1 六角切面外管', desc: '六邊形棱柱外管配六面直槽減重凹刻，辨識度極高（Bang Bang 實物塑型）' },
    { key: 'tornado',  name: 'Dr. Black Spiral Storm 螺旋深槽外管', desc: '連續深切螺旋扭紋比賽外管，於鏤空滑套內盡顯流線金屬光澤' },
    { key: 'fluted',   name: 'Dr. Black Dinging / AM 直槽外管', desc: '8 道直向 CNC 輕量化凹槽＋雙閉鎖肋條藥室，經典實戰結構' },
    { key: 'threaded', name: 'CowCow / Nine Ball 11mm CW 螺紋外管', desc: '外螺紋比賽管，方便直鎖 Open 制退器或轉接頭' },
    { key: 'bull',     name: 'Revanchist / Match 厚壁平口比賽管', desc: '漸粗錐形厚壁平口配 .38 Super 平面藥室，經典 Standard 淨槍質感' },
  ],
  compensator: [
    { key: 'none',            name: '無制退器 (Standard 合規)', desc: '保留標準槍口長度，符合 Standard 225mm 盒規' },
    { key: 'limcat_3port',    name: 'Limcat 3-Port Saber Cat 制退器', desc: '三氣室加長 Open 賽車制退器＋前端側向排氣孔（只限 Open 組）' },
    { key: 'inf_2port',       name: 'Revanchist INF 雙口側排氣制退器', desc: '雙頂部凹弧排氣室＋雙側直立排氣孔＋底拱收線（Bang Bang 實物塑型）' },
    { key: 'rev_stac',        name: 'Revanchist Stac 單口緊湊制退器', desc: '單大口斜切緊湊造型＋下圓環導桿座，輕巧俐落（Bang Bang 實物塑型）' },
    { key: 'revanchist_open', name: 'Revanchist / Dr. Black Open 制退器', desc: '流線雙氣口造型，緊密銜接滑套線條（只限 Open 組）' },
  ],
  magwell: [
    { key: 'none',           name: '無彈匣井 (素身)', desc: '最窄寬度，極致輕便' },
    { key: 'am_huge_inf',    name: 'Revanchist Lim XL / AM Huge 彈匣井', desc: '超大喇叭口配側身導角切面與防撞底墊，高速換彈容錯最高（44.5mm）' },
    { key: 'drblack_type_c', name: 'Dr. Black Type-C 切角競賽彈匣井', desc: '低矮俐落多面倒角配側溝槽，精準兼顧 Standard 45mm 盒寬（Bang Bang 實物塑型）' },
    { key: 'comp_2011',      name: 'Mechanics Guy 2011 競賽彈匣井', desc: 'CNC 鋁合金比賽比例，兼顧換彈速度與 Standard 盒寬' },
    { key: 'inf_slim',       name: 'Revanchist Standard / GSB 修身彈匣井', desc: '45° 前緣斜切修身喇叭口，輕鬆通過 45mm Standard 盒規' },
  ],
  optic: [
    { key: 'iron',       name: 'Dr. Black / BBT Bo-Mar 光纖機械瞄具', desc: 'Standard 必備！可調式 Bo-Mar 照門配三柱鏤空發光光纖準星（Bang Bang 實物塑型）' },
    { key: 'cmore_90',   name: 'Revanchist Limcat 鏤空擋焰鏡橋 + RTS2', desc: '真穿透三角桁架側橋＋5 顆沉頭螺絲＋45° 前擋焰板（Bang Bang 實物塑型）' },
    { key: 'inf_bridge', name: 'Revanchist INF 雙邊龍門鏡橋 V2 + HKK XH01', desc: '雙側 3 槽斜紋跨橋配大視窗綠鍍膜 XH01 微型紅點（Bang Bang 實物塑型）' },
    { key: 'rmr_slide',  name: 'HKK XH01 / Nutrek 滑套直裝紅點鏡', desc: '滑套直裝大視窗 Reflex 紅點，低軸線快速抓點（Open 組）' },
  ],
  trigger: [
    { key: 'rev_type_h',      name: 'Revanchist Type-H 幾何鏤空平板扳機', desc: '全深 CNC 鋁盒扳機配平行斜向減重槽與行程調整螺孔（Bang Bang 實物塑型）' },
    { key: 'flat_type_l',     name: 'Revanchist Flat Type-L 三孔平板扳機', desc: '直身三孔平板比賽扳機，扣動行程清晰俐落' },
    { key: 'skeleton_curved', name: 'Revanchist Type-F / AM 鏤空弧形扳機', desc: '經典三孔鏤空弧面設計，貼合指腹曲線' },
    { key: 'short_speed',     name: 'Revanchist Type-G 競技短平板扳機', desc: '極短觸發距離，專為高速雙擊 Double Tap 打造' },
  ],
  hammer: [
    { key: 'drblack_anvil',  name: 'Dr. Black Hammer-Type 幾何鐵鎚擊鎚', desc: '標誌性 T 字鐵鎚頭幾何 CNC 輪廓，視覺辨識度滿分（Bang Bang 實物塑型）' },
    { key: 'inf_ring',       name: 'AM Infinity SV / GSB STI 圓環擊鎚', desc: 'CNC 鋼製經典 SV 圓環造型，清脆擊發手感' },
    { key: 'tiger_skeleton', name: 'CowCow Tiger / Limcat 三角鏤空擊鎚', desc: '前衛三角減重擊鎚，極低慣量加速擊發反應' },
  ],
  controls: [
    { key: 'none',       name: '無滑套拉柄 (Standard 合規)', desc: '保持 45mm 標準盒寬' },
    { key: 'zig_racker', name: 'Revanchist Left V2 / MG Zig 階梯拉柄', desc: '真 Z 字折角階梯 CNC 左拉柄＋尾端防滑凸耳（Bang Bang 實物塑型）' },
    { key: 'tall_boy',   name: 'Sekio Tall Boy 高聳比賽拉柄', desc: '高角度斜柄設計，避開 C-More 鏡橋（Open 專用）' },
  ],
  magBasePad: [
    { key: 'standard_pad',   name: 'DAA / Dr. Black 標準 CNC 彈匣底板', desc: '完美通過 Standard 150mm 盒高，底面弧形止滑槽＋角位鎖釘（Bang Bang 實物塑型）' },
    { key: 'extended_plus2', name: 'CTM APEX / Novritsch +2 比賽加厚底板', desc: '方便高速拔匣，壓線貼合 Standard 盒高（約 148mm）' },
    { key: 'open_170mm',     name: 'JDG 170mm Open 加長比賽彈匣 (40R)', desc: 'Open 公開組 170mm 滿規彈匣（起射上限 28 發）' },
  ],
};

const THUMBREST_OPTIONS = [
  { key: 'none',           name: '無拇指托 (Standard 合規)' },
  { key: 'rev_ts_pedal',   name: 'Revanchist TS 折翼式寬面拇指托 (Open · 實物塑型)' },
  { key: 'rev_adjustable', name: 'Revanchist INF 可調式格紋拇指托 V2 (Open)' },
  { key: 'keke_pear',      name: 'KEKE TAC 蜂巢多孔可調拇指托 (Open · 實物塑型)' },
];

class AppController {
  constructor() {
    this.catalogPayload = null;
    this.parts = [];
    this.currency = 'HKD';
    this.activeMainTab = 'studio';
    this.activePartTab = 'slide';
    this.config = this._loadInitialConfig();

    this.studio = new PistolStudio3D(document.getElementById('canvasContainer'));
    this.catalogView = new CatalogViewController(document.getElementById('viewCatalog'), {
      onApplyPart: (part) => this.applyCatalogPartTo3D(part),
      getCurrency: () => this.currency,
    });

    this._bindTopbarAndDock();
    this._renderPresetButtons();
    this._init();
  }

  _clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  _loadInitialConfig() {
    const fromHash = decodeConfigFromHash(window.location.hash);
    if (fromHash && fromHash.finishes) return fromHash;
    try {
      const saved = localStorage.getItem('hk_ipsc_hicapa_build_v1');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.finishes) return parsed;
      }
    } catch {}
    return this._clone(PRESET_BUILDS[0].config);
  }

  async _init() {
    try {
      const resp = await fetch('data/jkarmy_ipsc_parts.json');
      this.catalogPayload = await resp.json();
      this.parts = this.catalogPayload.parts || [];
      document.getElementById('catalogCountBadge').textContent = String(this.parts.length);

      // Default select top 3 popular IPSC internal upgrades if brand new build
      if (!this.config.selectedInternals || this.config.selectedInternals.length === 0) {
        const internals = this.parts.filter((p) => p.category === 'internals');
        this.config.selectedInternals = internals.slice(0, 3).map((p) => p.id);
      }

      this.catalogView.setData(this.catalogPayload);
    } catch (err) {
      console.error('Failed to load catalog JSON:', err);
      this.showToast('⚠️ 載入零件資料失敗，請透過 python serve.py 啟動網頁');
    }

    this.syncAll(true);
  }

  showToast(msg) {
    const box = document.getElementById('toastBox');
    box.textContent = msg;
    box.classList.remove('hidden');
    clearTimeout(this._toastTimer);
    this._toastTimer = setTimeout(() => box.classList.add('hidden'), 2800);
  }

  persistLocal() {
    try {
      localStorage.setItem('hk_ipsc_hicapa_build_v1', JSON.stringify(this.config));
    } catch {}
  }

  syncAll(rebuild3d = true) {
    this.persistLocal();
    const evalResult = evaluateBuild(this.config);

    // Sync top controls
    document.getElementById('btnDivOpen').classList.toggle('active', this.config.division === 'open');
    document.getElementById('btnDivStandard').classList.toggle('active', this.config.division === 'standard');
    document.getElementById('btnLen51').classList.toggle('active', this.config.slideLength === '5.1');
    document.getElementById('btnLen43').classList.toggle('active', this.config.slideLength === '4.3');
    document.getElementById('btnCurrHkd').classList.toggle('active', this.currency === 'HKD');
    document.getElementById('btnCurrUsd').classList.toggle('active', this.currency === 'USD');

    if (rebuild3d) {
      this.studio.rebuildPistol(this.config, evalResult.dimensions.fitsBox);
    } else {
      this.studio.setStandardBoxStatus(evalResult.dimensions.fitsBox);
    }

    this._renderPartTabs();
    this._renderPartEditor();
    this._renderComplianceHud(evalResult);
    this._renderBom();
  }

  _bindTopbarAndDock() {
    // Main view tabs
    document.querySelectorAll('.nav-tab').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeMainTab = btn.dataset.tab;
        document.getElementById('tabBtnStudio').classList.toggle('active', this.activeMainTab === 'studio');
        document.getElementById('tabBtnCatalog').classList.toggle('active', this.activeMainTab === 'catalog');
        document.getElementById('viewStudio').classList.toggle('hidden', this.activeMainTab !== 'studio');
        document.getElementById('viewCatalog').classList.toggle('hidden', this.activeMainTab !== 'catalog');
        if (this.activeMainTab === 'catalog') {
          this.catalogView.render();
        }
      });
    });

    // Currency toggle
    document.getElementById('btnCurrHkd').addEventListener('click', () => {
      this.currency = 'HKD';
      this.syncAll(false);
      if (this.activeMainTab === 'catalog') this.catalogView.render();
    });
    document.getElementById('btnCurrUsd').addEventListener('click', () => {
      this.currency = 'USD';
      this.syncAll(false);
      if (this.activeMainTab === 'catalog') this.catalogView.render();
    });

    // Division & slide length
    document.getElementById('btnDivOpen').addEventListener('click', () => {
      this.config.division = 'open';
      this.syncAll(false);
    });
    document.getElementById('btnDivStandard').addEventListener('click', () => {
      this.config.division = 'standard';
      this.studio.setStandardBoxVisible(true);
      document.getElementById('btnBoxToggle').classList.add('active');
      this.syncAll(false);
    });
    document.getElementById('btnLen51').addEventListener('click', () => {
      this.config.slideLength = '5.1';
      this.syncAll(true);
    });
    document.getElementById('btnLen43').addEventListener('click', () => {
      this.config.slideLength = '4.3';
      this.syncAll(true);
    });

    // Randomize finishes
    document.getElementById('btnRandomize').addEventListener('click', () => {
      const palette = ['matte_black', 'gloss_black', 'brushed_silver', 'tin_gold', 'anodized_red', 'anodized_blue', 'anodized_purple', 'anodized_green', 'anodized_orange', 'anodized_pink', 'rainbow_oil', 'gunmetal_grey', 'rose_gold', 'copper_bronze'];
      const pick = () => palette[Math.floor(Math.random() * palette.length)];
      const base = ['matte_black', 'gloss_black', 'brushed_silver', 'gunmetal_grey'][Math.floor(Math.random() * 4)];
      const accent = pick();
      this.config.twoTone = { slide: true, frame: Math.random() > 0.4 };
      this.config.finishes.slide = { finishId: base };
      this.config.finishes.slideAccent = { finishId: accent };
      this.config.finishes.frame = { finishId: Math.random() > 0.5 ? base : 'matte_black' };
      this.config.finishes.frameAccent = { finishId: accent };
      this.config.finishes.grip = { finishId: 'matte_black' };
      this.config.finishes.gripInsert = { finishId: accent };
      this.config.finishes.outerBarrel = { finishId: pick() };
      this.config.finishes.compensator = { finishId: base };
      this.config.finishes.magwell = { finishId: accent };
      this.config.finishes.trigger = { finishId: accent };
      this.config.finishes.hammer = { finishId: accent };
      this.config.finishes.safeties = { finishId: accent };
      this.config.finishes.opticMount = { finishId: accent };
      this.config.finishes.slideRacker = { finishId: accent };
      this.config.finishes.thumbRest = { finishId: accent };
      this.config.finishes.magBasePad = { finishId: accent };
      this.syncAll(true);
      this.showToast('🎲 已套用全新賽槍配色靈感！');
    });

    // Share URL
    document.getElementById('btnShareUrl').addEventListener('click', async () => {
      const hash = encodeConfigToHash(this.config);
      const url = `${window.location.origin}${window.location.pathname}${hash}`;
      window.history.replaceState(null, '', hash);
      try {
        await navigator.clipboard.writeText(url);
        this.showToast('🔗 設計分享連結已複製到剪貼簿！');
      } catch {
        this.showToast('🔗 已更新網址列分享連結，可直接複製網址！');
      }
    });

    // Save / Load JSON
    document.getElementById('btnSaveJson').addEventListener('click', () => {
      downloadBuildJson(this.config);
      this.showToast('💾 已下載 JSON 設計存檔');
    });
    document.getElementById('btnLoadJson').addEventListener('click', () => {
      document.getElementById('fileLoadJson').click();
    });
    document.getElementById('fileLoadJson').addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (parsed && parsed.finishes) {
            this.config = parsed;
            this.syncAll(true);
            this.showToast('📂 已成功載入設計方案！');
          }
        } catch {
          this.showToast('⚠️ JSON 檔案格式不正確');
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Dock Camera Angles
    document.querySelectorAll('.dock-btn[data-cam]').forEach((btn) => {
      btn.addEventListener('click', () => this.studio.setCameraPreset(btn.dataset.cam));
    });

    // Blowback & Auto Cycle
    document.getElementById('btnBlowback').addEventListener('click', () => {
      this.studio.triggerBlowback();
    });
    const btnCycle = document.getElementById('btnAutoCycle');
    btnCycle.addEventListener('click', () => {
      const next = !btnCycle.classList.contains('active');
      btnCycle.classList.toggle('active', next);
      this.studio.setAutoCycle(next);
    });

    // Standard Box Gauge Toggle
    const btnBox = document.getElementById('btnBoxToggle');
    btnBox.addEventListener('click', () => {
      const next = !btnBox.classList.contains('active');
      btnBox.classList.toggle('active', next);
      this.studio.setStandardBoxVisible(next);
    });

    // Auto Rotate
    const btnRot = document.getElementById('btnAutoRotate');
    btnRot.addEventListener('click', () => {
      const next = !btnRot.classList.contains('active');
      btnRot.classList.toggle('active', next);
      this.studio.setAutoRotate(next);
    });

    // Exploded View
    const sliderExp = document.getElementById('sliderExplode');
    const btnExp = document.getElementById('btnExplodeToggle');
    sliderExp.addEventListener('input', () => {
      const v = Number(sliderExp.value) / 100;
      this.studio.setExplode(v);
      btnExp.classList.toggle('active', v > 0.05);
    });
    btnExp.addEventListener('click', () => {
      const active = !btnExp.classList.contains('active');
      btnExp.classList.toggle('active', active);
      sliderExp.value = active ? '100' : '0';
      this.studio.setExplode(active ? 1 : 0);
    });

    // Screenshot download
    document.getElementById('btnScreenshot').addEventListener('click', () => {
      const dataUrl = this.studio.captureScreenshotDataUrl();
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `hk-ipsc-hicapa-${this.config.division}-${Date.now()}.png`;
      a.click();
      this.showToast('📸 高清 3D 截圖已下載！');
    });

    // BOM export buttons
    document.getElementById('btnCopyBom').addEventListener('click', async () => {
      const bom = buildBomItems(this.config, this.parts);
      const txt = formatBomPlainText(bom, this.config, this.currency);
      try {
        await navigator.clipboard.writeText(txt);
        this.showToast('📋 完整配單文字與 JK Army 連結已複製！');
      } catch {
        this.showToast('⚠️ 瀏覽器不支援自動複製，請改用匯出 CSV');
      }
    });
    document.getElementById('btnExportBomCsv').addEventListener('click', () => {
      const bom = buildBomItems(this.config, this.parts);
      exportBomCsv(bom, this.config);
      this.showToast('⬇ 已匯出 BOM 配單 CSV！');
    });
  }

  _renderPresetButtons() {
    const wrap = document.getElementById('presetButtons');
    wrap.innerHTML = PRESET_BUILDS.map((p) => `<button class="preset-btn" data-preset="${p.id}">${p.label}</button>`).join('');
    wrap.querySelectorAll('.preset-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const found = PRESET_BUILDS.find((p) => p.id === btn.dataset.preset);
        if (!found) return;
        const keepInternals = this.config.selectedInternals || [];
        this.config = this._clone(found.config);
        this.config.selectedInternals = keepInternals;
        const isStd = this.config.division === 'standard';
        this.studio.setStandardBoxVisible(isStd);
        document.getElementById('btnBoxToggle').classList.toggle('active', isStd);
        this.syncAll(true);
        this.showToast(`已載入預設賽槍：${found.label}`);
      });
    });
  }

  _renderPartTabs() {
    const wrap = document.getElementById('partTabs');
    wrap.innerHTML = PART_TABS.map((t) => `
      <button class="part-tab-btn ${this.activePartTab === t.id ? 'active' : ''}" data-part="${t.id}">
        ${t.label}
      </button>
    `).join('');
    wrap.querySelectorAll('.part-tab-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activePartTab = btn.dataset.part;
        this._renderPartTabs();
        this._renderPartEditor();
      });
    });
  }

  _renderFinishPickerHtml(finishKey, titleLabel) {
    const spec = this.config.finishes[finishKey] || { finishId: 'matte_black' };
    const isCustom = spec.finishId === 'custom';
    const curHex = spec.customHex || '#c91f2e';
    const curMetal = spec.metalness ?? 0.88;
    const curRough = spec.roughness ?? 0.26;
    const activePreset = FINISH_PRESETS.find((f) => f.id === spec.finishId);

    return `
      <div class="finish-studio" data-finish-key="${finishKey}">
        <div class="finish-title-row">
          <span class="field-label" style="margin:0">${titleLabel}</span>
          <span style="font-size:11px;color:var(--gold);font-weight:700">${isCustom ? `自訂色 ${curHex}` : (activePreset?.nameZh || '')}</span>
        </div>
        <div class="swatch-grid">
          ${FINISH_PRESETS.map((f) => `
            <button
              class="swatch-btn ${spec.finishId === f.id ? 'active' : ''} ${f.id === 'rainbow_oil' ? 'swatch-rainbow' : ''} ${f.id === 'carbon_fiber' ? 'swatch-carbon' : ''}"
              data-finish-key="${finishKey}"
              data-finish-id="${f.id}"
              title="${f.nameZh}"
              style="background:${f.hex};"
            ></button>
          `).join('')}
        </div>
        <div class="custom-color-box">
          <div class="custom-color-row">
            <input type="color" class="custom-hex-input" data-finish-key="${finishKey}" value="${curHex}" title="自訂色盤" />
            <span style="font-size:11.5px;color:var(--text-2);flex:1">自訂金屬色盤 (Custom Color)</span>
            <button class="btn btn-ghost btn-sm btn-apply-accent-all" data-finish-key="${finishKey}" title="將此色套用到所有陽極點綴件">同步點綴色</button>
          </div>
          <div class="slider-row">
            <span>金屬度</span>
            <input type="range" class="custom-metal-input" data-finish-key="${finishKey}" min="0" max="100" value="${Math.round(curMetal * 100)}" />
            <span>粗糙度</span>
            <input type="range" class="custom-rough-input" data-finish-key="${finishKey}" min="5" max="95" value="${Math.round(curRough * 100)}" />
          </div>
        </div>
      </div>
    `;
  }

  _getSlotCatalogParts(tabId) {
    const slotMap = {
      slide: ['slide'],
      frame: ['frame'],
      grip: ['grip'],
      outerBarrel: ['outerBarrel'],
      compensator: ['compensator'],
      magwell: ['magwell'],
      optic: ['optic', 'ironSights'],
      trigger: ['trigger'],
      hammer: ['hammer', 'gripSafety', 'thumbSafety'],
      controls: ['slideRacker', 'thumbRest', 'controls'],
      magBasePad: ['magBasePad'],
    };
    const allowed = slotMap[tabId] || [tabId];
    return this.parts.filter((p) => allowed.includes(p.partSlot));
  }

  _renderSlotSkuPickerHtml(tab) {
    const slotParts = this._getSlotCatalogParts(tab.id);
    if (!slotParts.length) return '';

    const bbParts = slotParts.filter((p) => p.store === 'Bang Bang');
    const gsbParts = slotParts.filter((p) => p.store !== 'Bang Bang' && p.brand === 'Gunsmith Bros');
    const mgParts = slotParts.filter((p) => p.store !== 'Bang Bang' && p.brand === 'Mechanics Guy');
    const otherParts = slotParts.filter((p) => p.store !== 'Bang Bang' && p.brand !== 'Gunsmith Bros' && p.brand !== 'Mechanics Guy');

    const sel = this.config.selectedSkus || {};
    const activeId = sel[tab.slot] || (tab.id === 'controls' ? (sel.slideRacker || sel.thumbRest) : '') || (tab.id === 'optic' ? sel.ironSights : '') || '';

    const renderOpt = (p) => {
      const stockTag = p.inStock ? '現貨' : '暫缺';
      const priceTag = p.priceUsd > 0 ? formatPrice(p.priceUsd, this.currency) : '價格待定';
      const shortName = p.name.replace(/\s*For\s+(?:Tokyo\s+)?(?:Marui\s+)?(?:TM\s+)?Hi-?Capa.*$/i, '').trim();
      return `<option value="${p.id}" ${activeId === p.id ? 'selected' : ''}>[${stockTag}] ${shortName} (${priceTag})</option>`;
    };

    const groupsHtml = [
      bbParts.length ? `<optgroup label="🎯 Bang Bang Airsoft 實物零件 (${bbParts.length} 款)">${bbParts.map(renderOpt).join('')}</optgroup>` : '',
      gsbParts.length ? `<optgroup label="⭐ Gunsmith Bros — JK Army (${gsbParts.length} 款)">${gsbParts.map(renderOpt).join('')}</optgroup>` : '',
      mgParts.length ? `<optgroup label="⭐ Mechanics Guy — JK Army (${mgParts.length} 款)">${mgParts.map(renderOpt).join('')}</optgroup>` : '',
      otherParts.length ? `<optgroup label="其他 IPSC 品牌 — JK Army (${otherParts.length} 款)">${otherParts.map(renderOpt).join('')}</optgroup>` : '',
    ].join('');

    return `
      <div class="finish-studio studio-sku-picker">
        <div class="finish-title-row">
          <span class="field-label" style="margin:0">實物型號直選（Bang Bang × J.K. ARMY）</span>
          <span style="font-size:11px;color:var(--gold);font-weight:700">${slotParts.length} 款可選</span>
        </div>
        <select id="slotSkuSelect" class="select-ctrl studio-sku-select">
          <option value="">— 自動依上方 3D 款式配對實物零件 —</option>
          ${groupsHtml}
        </select>
      </div>
    `;
  }

  _renderPartEditor() {
    const container = document.getElementById('partEditorContainer');
    const tab = PART_TABS.find((t) => t.id === this.activePartTab) || PART_TABS[0];
    const styles = STYLE_OPTIONS[tab.id] || [];
    const currentStyle = this.config[tab.configKey];

    let extraControlsHtml = '';
    if (tab.id === 'optic' && this.config.opticMode === 'iron') {
      extraControlsHtml = `
        <div class="finish-studio">
          <span class="field-label">光纖管發光顏色 (Fiber Optic Rod)</span>
          <div class="segmented full-width">
            <button class="seg-btn fiber-btn ${this.config.fiberColor === 'green' ? 'active' : ''}" data-fiber="green">🟢 亮綠 Green</button>
            <button class="seg-btn fiber-btn ${this.config.fiberColor === 'red' ? 'active' : ''}" data-fiber="red">🔴 亮紅 Red</button>
            <button class="seg-btn fiber-btn ${this.config.fiberColor === 'orange' ? 'active' : ''}" data-fiber="orange">🟠 亮橙 Orange</button>
          </div>
        </div>
      `;
    }

    if (tab.id === 'controls') {
      extraControlsHtml = `
        <div class="finish-studio">
          <span class="field-label">拇指托款式 Thumb Rest (Gas Pedal)</span>
          <div class="style-grid" style="margin-bottom:0">
            ${THUMBREST_OPTIONS.map((opt) => {
              const sku = opt.key !== 'none' ? matchCatalogPart(this.parts, 'thumbRest', opt.key) : null;
              return `
                <button class="style-card thumbrest-opt ${this.config.thumbRest === opt.key ? 'active' : ''}" data-tr="${opt.key}">
                  <div class="style-card-top">
                    <span class="style-name">${opt.name}</span>
                    ${sku ? `<span class="style-price">${formatPrice(sku.priceUsd, this.currency)}</span>` : ''}
                  </div>
                </button>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    let twoToneToggleHtml = '';
    if (tab.twoToneKey) {
      const checked = !!this.config.twoTone?.[tab.twoToneKey];
      twoToneToggleHtml = `
        <label class="toggle-line">
          <span>✨ 啟用 Two-Tone 雙色 CNC 倒角／槽位配色</span>
          <input type="checkbox" id="chkTwoTone" data-tt="${tab.twoToneKey}" ${checked ? 'checked' : ''} style="accent-color:var(--gold)" />
        </label>
      `;
    }

    let secondaryFinishHtml = '';
    if (tab.accentKey) {
      const showSecondary = !tab.twoToneKey || this.config.twoTone?.[tab.twoToneKey];
      if (showSecondary) {
        const labelMap = {
          slideAccent: '滑套副色（雙色倒角與溝槽）',
          frameAccent: '槍架副色（導軌與切槽點綴）',
          gripInsert: '握把止滑砂紙 / 內插色',
          redDot: '紅點鏡本體顏色',
          safeties: '虎口保險 & 雙邊拇指保險顏色',
          thumbRest: '拇指托 (Gas Pedal) 顏色',
        };
        secondaryFinishHtml = this._renderFinishPickerHtml(tab.accentKey, labelMap[tab.accentKey] || '副色質感');
      }
    }

    const mainFinishLabels = {
      slide: '滑套主體材質與顏色',
      frame: '下身槍架主體材質與顏色',
      grip: '握把主體材質與顏色',
      outerBarrel: '外管金屬質感與顏色',
      compensator: '制退器材質與顏色',
      magwell: '彈匣井材質與顏色',
      opticMount: '鏡橋 / 鏡座材質與顏色',
      trigger: '扳機材質與顏色',
      hammer: '擊鎚金屬材質與顏色',
      slideRacker: '滑套拉柄顏色',
      magBasePad: '彈匣底板顏色',
    };

    container.innerHTML = `
      <div class="editor-header">
        <h3>${tab.label}</h3>
        <span>款式與塗裝自訂</span>
      </div>

      <div class="style-grid">
        ${styles.map((st) => {
          const matchedSku = st.key !== 'none'
            ? matchCatalogPart(this.parts, tab.id === 'controls' ? 'slideRacker' : (tab.id === 'optic' && st.key === 'iron' ? 'ironSights' : tab.slot), st.key)
            : null;
          return `
            <button class="style-card part-style-opt ${currentStyle === st.key ? 'active' : ''}" data-style="${st.key}">
              <div class="style-card-top">
                <span class="style-name">${st.name}</span>
                ${matchedSku ? `<span class="style-price">${formatPrice(matchedSku.priceUsd, this.currency)}</span>` : '<span class="style-price">HK$0</span>'}
              </div>
              <div class="style-sub">${st.desc}</div>
            </button>
          `;
        }).join('')}
      </div>

      ${this._renderSlotSkuPickerHtml(tab)}
      ${extraControlsHtml}
      ${twoToneToggleHtml}
      ${this._renderFinishPickerHtml(tab.finishKey, mainFinishLabels[tab.finishKey] || '材質與顏色')}
      ${secondaryFinishHtml}
    `;

    // Bind direct J.K. ARMY SKU selector (works for both in-stock & out-of-stock parts!)
    const slotSkuSelect = container.querySelector('#slotSkuSelect');
    if (slotSkuSelect) {
      slotSkuSelect.addEventListener('change', (e) => {
        const partId = e.target.value;
        if (!partId) {
          if (this.config.selectedSkus) {
            delete this.config.selectedSkus[tab.slot];
          }
          this.syncAll(true);
          return;
        }
        const part = this.parts.find((p) => p.id === partId);
        if (part) {
          this.applyCatalogPartTo3D(part, false);
        }
      });
    }

    // Bind Style selection
    container.querySelectorAll('.part-style-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.config[tab.configKey] = btn.dataset.style;
        // Clear pinned custom SKU for this slot so it auto-matches the new style
        if (this.config.selectedSkus) {
          delete this.config.selectedSkus[tab.slot];
          if (tab.id === 'controls') delete this.config.selectedSkus.slideRacker;
        }
        this.syncAll(true);
      });
    });

    // Bind Fiber color
    container.querySelectorAll('.fiber-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.config.fiberColor = btn.dataset.fiber;
        this.syncAll(true);
      });
    });

    // Bind Thumb rest style
    container.querySelectorAll('.thumbrest-opt').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.config.thumbRest = btn.dataset.tr;
        if (this.config.selectedSkus) delete this.config.selectedSkus.thumbRest;
        this.syncAll(true);
      });
    });

    // Bind Two-Tone toggle
    const chkTT = container.querySelector('#chkTwoTone');
    if (chkTT) {
      chkTT.addEventListener('change', () => {
        if (!this.config.twoTone) this.config.twoTone = {};
        this.config.twoTone[chkTT.dataset.tt] = chkTT.checked;
        this.syncAll(true);
      });
    }

    // Bind Swatches (fast in-place GPU material update; only rebuild if switching Standard <-> Physical iridescence)
    container.querySelectorAll('.swatch-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fk = btn.dataset.finishKey;
        const fid = btn.dataset.finishId;
        this.config.finishes[fk] = { finishId: fid };
        this.persistLocal();
        const updated = this.studio.updateMaterialSlot(fk, this.config);
        if (!updated) {
          this.studio.rebuildPistol(this.config, evaluateBuild(this.config).dimensions.fitsBox);
        }
        const studioBox = btn.closest('.finish-studio');
        studioBox?.querySelectorAll('.swatch-btn').forEach((s) => s.classList.toggle('active', s === btn));
        const labelSpan = studioBox?.querySelector('.finish-title-row span:last-child');
        const preset = FINISH_PRESETS.find((f) => f.id === fid);
        if (labelSpan && preset) labelSpan.textContent = preset.nameZh;
      });
    });

    // Bind Custom Color & Metallic/Roughness Sliders (zero-DOM-thrash 60fps in-place update!)
    container.querySelectorAll('.custom-hex-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const fk = inp.dataset.finishKey;
        const prev = this.config.finishes[fk] || {};
        this.config.finishes[fk] = {
          finishId: 'custom',
          customHex: inp.value,
          metalness: prev.metalness ?? 0.88,
          roughness: prev.roughness ?? 0.25,
        };
        if (!this.studio.updateMaterialSlot(fk, this.config)) {
          this.studio.rebuildPistol(this.config, evaluateBuild(this.config).dimensions.fitsBox);
        }
        const studioBox = inp.closest('.finish-studio');
        studioBox?.querySelectorAll('.swatch-btn.active').forEach((s) => s.classList.remove('active'));
        const labelSpan = studioBox?.querySelector('.finish-title-row span:last-child');
        if (labelSpan) labelSpan.textContent = `自訂色 ${inp.value}`;
        clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this.persistLocal(), 250);
      });
    });

    container.querySelectorAll('.custom-metal-input, .custom-rough-input').forEach((inp) => {
      inp.addEventListener('input', () => {
        const fk = inp.dataset.finishKey;
        const box = inp.closest('.finish-studio');
        const hex = box.querySelector('.custom-hex-input').value;
        const metal = Number(box.querySelector('.custom-metal-input').value) / 100;
        const rough = Number(box.querySelector('.custom-rough-input').value) / 100;
        this.config.finishes[fk] = {
          finishId: 'custom',
          customHex: hex,
          metalness: metal,
          roughness: rough,
        };
        if (!this.studio.updateMaterialSlot(fk, this.config)) {
          this.studio.rebuildPistol(this.config, evaluateBuild(this.config).dimensions.fitsBox);
        }
        clearTimeout(this._saveTimer);
        this._saveTimer = setTimeout(() => this.persistLocal(), 250);
      });
    });

    // Sync accent color across all race accent parts
    container.querySelectorAll('.btn-apply-accent-all').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fk = btn.dataset.finishKey;
        const spec = this._clone(this.config.finishes[fk] || { finishId: 'tin_gold' });
        ['slideAccent', 'frameAccent', 'magwell', 'trigger', 'hammer', 'safeties', 'opticMount', 'slideRacker', 'thumbRest', 'magBasePad'].forEach((k) => {
          this.config.finishes[k] = this._clone(spec);
        });
        this.syncAll(true);
        this.showToast('✨ 已將配色同步到全槍陽極金屬點綴件！');
      });
    });
  }

  _renderComplianceHud(res) {
    const hud = document.getElementById('complianceHud');
    hud.className = `hud-compliance ${res.isLegal ? 'is-legal' : 'is-illegal'}`;
    const d = res.dimensions;

    const violationsHtml = res.violations.length
      ? `
        <ul class="comp-issues">
          ${res.violations.map((v) => `<li><strong>${v.titleZh}</strong>：${v.detailZh}</li>`).join('')}
        </ul>
        <div style="margin-top:8px">
          <button id="btnAutoFixDiv" class="btn btn-gold btn-sm">✨ 一鍵修正為 ${res.divisionLabelZh} 合規配置</button>
        </div>
      `
      : '';

    const tipsHtml = res.warnings.length
      ? `<ul class="comp-tips">${res.warnings.map((w) => `<li>${w.titleZh}：${w.detailZh}</li>`).join('')}</ul>`
      : '';

    hud.innerHTML = `
      <div class="comp-status-row">
        <span class="comp-pill ${res.isLegal ? 'pass' : 'fail'}">
          ${res.isLegal ? '✅' : '⚠️'} HK IPSC ${res.divisionLabelZh}：${res.isLegal ? '完全合規' : `${res.violations.length} 項不合規`}
        </span>
      </div>
      <div class="dims-line">
        實測尺寸：${d.lengthMm} × ${d.heightMm} × ${d.widthMm} mm ${res.division === 'standard' ? (d.fitsBox ? '(盒規 PASS)' : '(超出 225×150×45)') : '(Open 無盒限)'}
      </div>
      ${violationsHtml}
      ${tipsHtml}
    `;

    hud.querySelector('#btnAutoFixDiv')?.addEventListener('click', () => {
      this.config = autoFixConfigForDivision(this.config, this.config.division);
      this.syncAll(true);
      this.showToast(`✅ 已自動調整為 HK IPSC ${res.divisionLabelZh} 合規配置！`);
    });
  }

  _renderBom() {
    const bom = buildBomItems(this.config, this.parts);
    document.getElementById('bomTotalPrimary').textContent = formatPrice(bom.totalUsd, this.currency, true);
    document.getElementById('bomTotalSecondary').textContent =
      this.currency === 'HKD' ? `US$${bom.totalUsd.toFixed(2)}` : `HK$${bom.totalHkd.toLocaleString('en-US')}`;
    document.getElementById('bomCountTag').textContent = `${bom.rows.length} 件`;

    const container = document.getElementById('bomListContainer');
    const externalRows = bom.rows.filter((r) => r.group === 'external');
    const allInternals = this.parts.filter((p) => p.category === 'internals');
    const selectedIntSet = new Set(this.config.selectedInternals || []);

    container.innerHTML = `
      <div class="bom-section-title">外部 3D 配裝零件 (${externalRows.length})</div>
      ${externalRows.map((r) => `
        <div class="bom-row">
          <div class="bom-row-top">
            <span class="bom-slot">${r.slotLabel}</span>
            <span class="bom-price">${formatPrice(r.part.priceUsd, this.currency)}</span>
          </div>
          <div class="bom-name">${r.part.name}</div>
          <div class="bom-link-row">
            <span>${r.part.brand}${r.part.inStock ? '' : ' · 暫缺'}</span>
            <a href="${r.part.url}" target="_blank" rel="noopener">${r.part.store === 'Bang Bang' ? 'Bang Bang 購買頁 ↗' : 'JK Army 購買頁 ↗'}</a>
          </div>
        </div>
      `).join('')}

      <div class="bom-section-title">IPSC 必改內部升級件（勾選計入總價）</div>
      ${allInternals.map((p) => `
        <label class="internal-check-row">
          <input type="checkbox" class="chk-internal" data-id="${p.id}" ${selectedIntSet.has(p.id) ? 'checked' : ''} />
          <div style="flex:1;min-width:0">
            <div class="bom-row-top">
              <span style="font-size:11px;font-weight:700;color:var(--text-1)">${p.brand}</span>
              <span class="bom-price">${formatPrice(p.priceUsd, this.currency)}</span>
            </div>
            <div class="bom-name" style="margin:2px 0">${p.name}</div>
            <div class="bom-link-row">
              <span>${p.inStock ? '現貨' : '暫缺'}</span>
              <a href="${p.url}" target="_blank" rel="noopener" onclick="event.stopPropagation()">商品頁 ↗</a>
            </div>
          </div>
        </label>
      `).join('')}
    `;

    container.querySelectorAll('.chk-internal').forEach((chk) => {
      chk.addEventListener('change', () => {
        const set = new Set(this.config.selectedInternals || []);
        if (chk.checked) set.add(chk.dataset.id);
        else set.delete(chk.dataset.id);
        this.config.selectedInternals = Array.from(set);
        this.persistLocal();
        this._renderBom();
      });
    });
  }

  /**
   * Called when user clicks "⚡ 套用到 3D" on any real JK Army SKU in the Catalog Explorer!
   */
  applyCatalogPartTo3D(part, switchTab = true) {
    if (part.category === 'internals') {
      const set = new Set(this.config.selectedInternals || []);
      set.add(part.id);
      this.config.selectedInternals = Array.from(set);
      this.syncAll(false);
      this.showToast(`⚙️ 已加入內部升級件到配單：${part.brand}`);
      return;
    }

    if (!this.config.selectedSkus) this.config.selectedSkus = {};
    this.config.selectedSkus[part.partSlot] = part.id;

    // Apply matching 3D style & length & color hint
    const slot = part.partSlot;
    const st = part.styleKey;
    const finishId = part.finishes?.[0] ? mapJkColorToFinishId(part.finishes[0]) : null;

    if (slot === 'slide') {
      this.config.slideStyle = st;
      if (part.meta?.length) this.config.slideLength = part.meta.length;
      if (finishId) this.config.finishes.slide = { finishId };
      this.activePartTab = 'slide';
    } else if (slot === 'frame') {
      this.config.frameStyle = st;
      if (finishId) this.config.finishes.frame = { finishId };
      this.activePartTab = 'frame';
    } else if (slot === 'grip') {
      this.config.gripStyle = st;
      if (finishId) this.config.finishes.grip = { finishId };
      this.activePartTab = 'grip';
    } else if (slot === 'outerBarrel') {
      this.config.outerBarrel = st;
      if (finishId) this.config.finishes.outerBarrel = { finishId };
      this.activePartTab = 'outerBarrel';
    } else if (slot === 'compensator') {
      this.config.compensator = st;
      if (finishId) this.config.finishes.compensator = { finishId };
      this.activePartTab = 'compensator';
    } else if (slot === 'magwell') {
      this.config.magwell = st;
      if (finishId) this.config.finishes.magwell = { finishId };
      this.activePartTab = 'magwell';
    } else if (slot === 'trigger') {
      this.config.triggerStyle = st;
      if (finishId) this.config.finishes.trigger = { finishId };
      this.activePartTab = 'trigger';
    } else if (slot === 'hammer') {
      this.config.hammerStyle = st;
      if (finishId) this.config.finishes.hammer = { finishId };
      this.activePartTab = 'hammer';
    } else if (slot === 'gripSafety' || slot === 'thumbSafety') {
      if (finishId) this.config.finishes.safeties = { finishId };
      this.activePartTab = 'hammer';
    } else if (slot === 'ironSights') {
      this.config.opticMode = 'iron';
      this.activePartTab = 'optic';
    } else if (slot === 'optic') {
      this.config.opticMode = st;
      if (finishId) this.config.finishes.opticMount = { finishId };
      this.activePartTab = 'optic';
    } else if (slot === 'slideRacker') {
      this.config.slideRacker = st;
      if (finishId) this.config.finishes.slideRacker = { finishId };
      this.activePartTab = 'controls';
    } else if (slot === 'thumbRest') {
      this.config.thumbRest = st;
      if (finishId) this.config.finishes.thumbRest = { finishId };
      this.activePartTab = 'controls';
    } else if (slot === 'magBasePad') {
      this.config.magBasePad = st;
      if (finishId) this.config.finishes.magBasePad = { finishId };
      this.activePartTab = 'magBasePad';
    }

    // Switch back to 3D Studio tab to show it immediately (when triggered from Catalog tab)
    if (switchTab) {
      document.getElementById('tabBtnStudio').click();
    }
    this.syncAll(true);
    this.showToast(`⚡ 已裝配到 3D 手槍：${part.brand} ${part.inStock ? '' : '(暫缺預覽) '}${part.categoryLabelZh}`);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__ipscApp = new AppController();
});
