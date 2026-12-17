# HK IPSC Hi-Capa 2011 3D Studio

香港實用射擊（HK IPSC）Hi-Capa 2011 3D 氣槍客製化改裝設計器與 Bang Bang Airsoft × J.K. ARMY 實物零件庫。

## Live Demo (GitHub Pages)

https://mrlu95.github.io/hk-ipsc-hicapa-3d/

## 功能簡介

- **3D 手槍客製化設計器**：以 Three.js 即時渲染 Hi-Capa 2011 零件結構、材質與陽極氧化配色，支援隨機配色、設計分享連結、JSON 存檔／載入及 BOM 匯出。
- **HK IPSC 零件總表**：整合 Bang Bang Airsoft（含實物產品照片）與 J.K. ARMY 零件資料（`data/jkarmy_ipsc_parts.json`），支援商店／品牌篩選、HKD / USD 幣別切換及 IPSC 組別規則檢查。

## 本機啟動

```bash
python serve.py
```

預設會開啟 `http://127.0.0.1:8080/`。

## 執行測試

```bash
python -m unittest discover -s tests
```
