USSD React Dashboard

This is a Vite + React prototype dashboard using:
- React 18
- Vite
- Framer Motion (animations)
- Recharts (charts)
- Tailwind via CDN (for rapid prototyping)

Data
- The three datasets are embedded in `src/data` as JSON:
  - `data_100k.json`
  - `data_200k.json`
  - `data_46k.json`

Run (PowerShell)

# install deps
npm install

# dev server
npm run dev

The app will open at http://localhost:5173 by default.

Notes
- This project uses Tailwind via CDN for quick styling. For production, you may want to install Tailwind properly and enable purging.
- The UI is a polished prototype; we can further refine icons, animations and styles to match the exact Business Red sample.
