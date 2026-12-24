# İstanbul Metro AI Analytics — Grafana Panel Plugin (`esgunoglu-metroai-panel`)

**Author:** Halime Beyza Eşgünoğlu  
**Course:** MIS 233.01 Advanced Web Development (Boğaziçi University, Fall 2026)

## Features
- Displays developer attribution (`Developed by Halime Beyza Eşgünoğlu`, configurable via `Developer Credit`).
- Interactive SVG time-series chart with hover tooltip, click-to-pin point inspection, and responsive layout.
- Client-side AI module (`src/utils/metroAnalyzer.ts`): Rolling Window Median / MAD anomaly detection, linear regression trend forecasting, and Precision / Recall / F1 evaluation when ground-truth labels (`is_anomaly`) are provided.
- Clean empty-data and API-error handling states.
- Unit tested via Jest (`src/utils/metroAnalyzer.test.ts`, 5/5 tests passing).

## Build & Run
```bash
npm install
npm run test:ci
npm run typecheck
npm run build
```
