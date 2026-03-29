# ProfitPilot - E-Commerce Profit Calculator

## Project Overview
- **Name**: ProfitPilot
- **Goal**: The most accurate e-commerce profit calculator for Etsy, Amazon FBA, Shopify & eBay sellers
- **Version**: 3.1.0

## Features
- **Multi-Platform Calculators**: Etsy, Amazon FBA, Shopify, eBay with all fee types
- **Real-Time Calculations**: Auto-calculate on input change with debounce
- **Professional PDF Reports**: Complete reports with input parameters, revenue breakdown, fee details, key metrics (jsPDF + AutoTable)
- **Plan Management**: Free / Pro ($9.99/mo) / Business ($29.99/mo) with localStorage persistence
- **Save Products**: Bookmark calculations (Free: 5, Pro: 100, Business: Unlimited)
- **Calculation History**: Auto-saved history (Free: 10 items, Pro: 30-day, Business: 1-year)
- **Bulk Calculator**: CSV-based bulk processing up to 100 items (Pro+ feature)
- **Light/Dark Mode**: Theme toggle with system preference detection
- **Responsive Design**: Mobile-first with Tailwind CSS
- **Chart Visualization**: Doughnut chart for profit/fees/COGS breakdown (Chart.js)

## Plan Limits
| Feature | Free | Pro ($9.99/mo) | Business ($29.99/mo) |
|---------|------|----------------|----------------------|
| All 4 Platforms | Yes | Yes | Yes |
| PDF Exports | 5/month | Unlimited | Unlimited |
| Saved Products | 5 | 100 | Unlimited |
| History | 10 items | 30-day | 1-year |
| Bulk Calculator | No | Yes (100 items) | Yes (100 items) |
| Team Accounts | No | No | 3 accounts |
| API Access | No | No | Yes |

## Tech Stack
- **Backend**: Hono (TypeScript) on Cloudflare Workers
- **Frontend**: Tailwind CSS (CDN), Chart.js 4.4.0, jsPDF + AutoTable
- **Font**: Plus Jakarta Sans (Google Fonts)
- **Icons**: Font Awesome 6.5.0
- **Build**: Vite + @hono/vite-build
- **Deployment**: Cloudflare Pages

## API Endpoints
| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/calculate/etsy` | Calculate Etsy fees & profit |
| POST | `/api/calculate/amazon` | Calculate Amazon FBA fees & profit |
| POST | `/api/calculate/shopify` | Calculate Shopify fees & profit |
| POST | `/api/calculate/ebay` | Calculate eBay fees & profit |
| POST | `/api/calculate/bulk` | Bulk calculate (up to 100 items) |
| GET | `/api/health` | Health check |

## Pages
- `/` - Main calculator page
- `/features` - Features overview
- `/pricing` - Pricing plans
- `/about` - About ProfitPilot
- `/contact` - Contact form
- `/privacy` - Privacy Policy
- `/terms` - Terms of Service

## Local Development
```bash
npm install
npm run build
npx wrangler pages dev dist --ip 0.0.0.0 --port 3000
```

## Deployment
```bash
npm run build
npx wrangler pages deploy dist --project-name profitpilot
```

## Last Updated
March 29, 2026
