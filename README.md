# ProfitPilot - E-Commerce Profit Calculator

## Project Overview
- **Name**: ProfitPilot
- **Goal**: The most accurate e-commerce profit calculator for Etsy, Amazon FBA, Shopify & eBay sellers
- **Version**: 3.2.0

## Features
- **Multi-Platform Calculators**: Etsy, Amazon FBA, Shopify, eBay with all fee types
- **Real-Time Calculations**: Auto-calculate on input change with debounce
- **Professional PDF Reports**: Complete reports with input parameters, revenue breakdown, fee details, key metrics
- **Plan Management**: Free / Pro ($9.99/mo) / Business ($29.99/mo) with localStorage persistence
- **Save Products**: Bookmark calculations (Free: 5, Pro: 100, Business: Unlimited)
- **Calculation History**: Auto-saved history (Free: 10 items, Pro: 30-day, Business: 1-year)
- **Bulk Calculator**: CSV-based bulk processing up to 100 items (Pro+ feature)
- **Light/Dark Mode**: Theme toggle with system preference detection
- **Admin Panel**: Full site management with password login

## Admin Panel (/admin)
**Password**: `ProfitPilot@2026`

### What You Can Edit:
| Section | Controls |
|---------|----------|
| **Branding** | Site name, accent word, tagline, description, footer text, copyright |
| **Hero Section** | Badge text, title lines, accent text, stat counters (add/remove) |
| **SEO** | Meta description |
| **Pricing Plans** | Plan names, prices, periods, feature lists for Free/Pro/Business |
| **Plan Limits** | PDF exports, saved products, history items, history days, bulk access |
| **Etsy Fees** | Listing fee, transaction rate, payment rate, offsite ads, currency conversion |
| **Amazon Fees** | Referral rates per category, FBA fulfillment rates per size, storage rates |
| **Shopify Fees** | Monthly cost, processing rate, flat fee, 3rd party penalty per plan |
| **eBay Fees** | Final value fees per category, store costs, payment rates, international fee |
| **Pages** | About, Contact, Privacy Policy, Terms of Service - full content editing |
| **FAQ** | Add/remove/edit questions and answers |
| **Social Links** | Twitter, YouTube, Instagram, LinkedIn, TikTok URLs |

## Plan Limits
| Feature | Free | Pro ($9.99/mo) | Business ($29.99/mo) |
|---------|------|----------------|----------------------|
| All 4 Platforms | Yes | Yes | Yes |
| PDF Exports | 5/month | Unlimited | Unlimited |
| Saved Products | 5 | 100 | Unlimited |
| History | 10 items | 30-day | 1-year |
| Bulk Calculator | No | Yes (100 items) | Yes (100 items) |

## Tech Stack
- **Backend**: Hono (TypeScript) on Cloudflare Workers
- **Frontend**: Tailwind CSS (CDN), Chart.js 4.4.0, jsPDF + AutoTable
- **Auth**: Cookie-based admin session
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
| POST | `/api/admin/login` | Admin login |
| POST | `/api/admin/logout` | Admin logout |
| GET | `/api/admin/check` | Check admin auth |
| GET | `/api/admin/config` | Get full config (auth required) |
| PUT | `/api/admin/config/:section` | Update config section (auth required) |
| GET | `/api/config/public` | Public config for frontend |

## Pages
- `/` - Main calculator page
- `/admin` - Admin panel (password protected)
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

## Last Updated
March 29, 2026
