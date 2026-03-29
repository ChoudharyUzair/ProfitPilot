# ProfitPilot - E-Commerce Profit Calculator

## Project Overview
- **Name**: ProfitPilot
- **Goal**: The most accurate e-commerce profit calculator for Etsy, Amazon FBA, Shopify & eBay sellers
- **Version**: 4.1.0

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
- **Payment Integration**: Stripe/PayPal/Razorpay support with demo checkout flow
- **Ad Pixels & Tracking**: Facebook, Google Analytics, TikTok, Snapchat, Pinterest pixel management
- **Announcement Bar**: Customizable site-wide notification banner
- **Maintenance Mode**: Take site offline with custom message
- **Email Settings**: SMTP, SendGrid, Resend configuration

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
| **Payment Integration** | Enable/disable payments, Stripe API keys, payment links, currency, test mode, custom provider |
| **Etsy Fees** | Listing fee, transaction rate, payment rate, offsite ads, currency conversion |
| **Amazon Fees** | Referral rates per category, FBA fulfillment rates per size, storage rates |
| **Shopify Fees** | Monthly cost, processing rate, flat fee, 3rd party penalty per plan |
| **eBay Fees** | Final value fees per category, store costs, payment rates, international fee |
| **Pages** | About, Contact, Privacy Policy, Terms of Service - full content editing |
| **FAQ** | Add/remove/edit questions and answers |
| **Social Links** | Twitter, YouTube, Instagram, LinkedIn, TikTok URLs |
| **Ad Pixels** | Facebook Pixel, Google Analytics, Google Ads, TikTok, Snapchat, Pinterest, custom code |
| **Announcement Bar** | Enable/disable, text, colors, link, dismissible toggle |
| **Maintenance Mode** | Enable/disable, custom message, admin access toggle |
| **Email Settings** | SMTP, SendGrid, or Resend configuration with from name/email |

## Payment Integration
- **Supported Providers**: Stripe, PayPal, Razorpay, custom
- **Demo Mode**: When payments are not configured, clicking a plan shows an animated demo checkout flow (no real charge)
- **Payment Links**: Configure Stripe Payment Links for Pro and Business plans
- **Test Mode**: Toggle between test and live Stripe keys
- **Checkout Flow**: Animated processing -> confirmation -> plan activation with benefit summary

## Ad Pixels & Tracking
- **Facebook / Meta Pixel**: Track PageView, conversions for Facebook/Instagram ads
- **Google Analytics (GA4)**: Full analytics tracking
- **Google Tag Manager**: Container-based tag management
- **TikTok Pixel**: Conversion tracking for TikTok ads
- **Snapchat Pixel**: Event tracking for Snapchat ads
- **Pinterest Tag**: Conversion tracking for Pinterest ads
- **Custom Head Code**: Inject any tracking script into site header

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
| POST | `/api/payment/create-checkout` | Create payment checkout (or demo) |
| GET | `/api/config/payment-status` | Get payment configuration status |
| POST | `/api/admin/login` | Admin login |
| POST | `/api/admin/logout` | Admin logout |
| GET | `/api/admin/check` | Check admin auth |
| GET | `/api/admin/config` | Get full config (auth required) |
| PUT | `/api/admin/config/:section` | Update config section (auth required) |
| PUT | `/api/admin/config/:section/:subsection` | Update nested config (auth required) |
| GET | `/api/config/public` | Public config for frontend |

## Pages
- `/` - Main calculator page (with demo checkout in upgrade modal)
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

## GitHub
- **Repository**: https://github.com/ChoudharyUzair/ProfitPilot

## Last Updated
March 29, 2026
