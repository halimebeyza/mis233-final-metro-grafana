# İstanbul Metro AI Datasource — Grafana Datasource Plugin (`esgunoglu-metroai-datasource`)

**Author:** Halime Beyza Eşgünoğlu  
**Course:** MIS 233.01 Advanced Web Development (Boğaziçi University, Fall 2026)

## Features
- Supports Istanbul Metro lines (`M2 Yenikapı - Hacıosman`, `M4 Kadıköy - Sabiha Gökçen`, `M5 Üsküdar - Samandıra`, `M11 Gayrettepe - İstanbul Havalimanı`).
- Three data modes:
  - **Mock Metro Dataset + AI Benchmark:** Realistic passenger series with known ground-truth crowd spikes (`is_anomaly`).
  - **İBB Open Data CKAN API (Live):** Queries `https://data.ibb.gov.tr/api/3/action/package_search?q=rayli`.
  - **Simulate Unreachable API Error:** Explicit 503 error state for verifying error handling.
- Supports both **Time Series** and **Table** output formats, configurable point count, and spike count.
- Unit tested via Jest (`src/datasource.test.ts`, 4/4 tests passing).

## Build & Test
```bash
npm install
npm run test:ci
npm run typecheck
npm run build
```
