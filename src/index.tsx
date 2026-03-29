import { Hono } from 'hono'
import { cors } from 'hono/cors'

const app = new Hono()
app.use('/api/*', cors())

// ==================== INTERFACES ====================
interface EtsyInput { sellingPrice: number; shippingPrice: number; cogs: number; offsiteAds: 'none'|'optional'|'mandatory'; currencyConversion: boolean; etsyPlus: boolean; quantity: number }
interface AmazonInput { sellingPrice: number; cogs: number; category: string; sizeCategory: string; weight: number; storageCuFt: number; storageSeason: 'standard'|'peak'; quantity: number }
interface ShopifyInput { sellingPrice: number; cogs: number; plan: 'basic'|'shopify'|'advanced'; thirdPartyGateway: boolean; monthlySales: number; quantity: number }
interface EbayInput { sellingPrice: number; shippingPrice: number; cogs: number; category: string; storeSubscription: 'none'|'starter'|'basic'|'premium'|'anchor'|'enterprise'; promotedListing: boolean; promotedRate: number; internationalFee: boolean; quantity: number }

// ==================== CALCULATORS ====================
function r(n: number) { return Math.round(n * 100) / 100 }

function calculateEtsyFees(input: EtsyInput) {
  const { sellingPrice, shippingPrice, cogs, offsiteAds, currencyConversion, etsyPlus, quantity } = input
  const total = sellingPrice + shippingPrice
  const listingFee = 0.20 * quantity
  const transactionFee = total * 0.065
  const paymentProcessing = (total * 0.03) + 0.25
  let offsiteAdsFee = 0
  if (offsiteAds === 'optional') offsiteAdsFee = total * 0.15
  if (offsiteAds === 'mandatory') offsiteAdsFee = total * 0.12
  const currencyFee = currencyConversion ? total * 0.025 : 0
  const etsyPlusFee = etsyPlus ? 10 : 0
  const totalFees = listingFee + transactionFee + paymentProcessing + offsiteAdsFee + currencyFee + etsyPlusFee
  const netProfit = total - totalFees - (cogs * quantity)
  const profitMargin = total > 0 ? (netProfit / total) * 100 : 0
  const roi = (cogs * quantity) > 0 ? (netProfit / (cogs * quantity)) * 100 : 0
  return { platform:'Etsy', revenue: r(total), fees: { listingFee: r(listingFee), transactionFee: r(transactionFee), paymentProcessing: r(paymentProcessing), offsiteAdsFee: r(offsiteAdsFee), currencyConversion: r(currencyFee), etsyPlus: r(etsyPlusFee) }, totalFees: r(totalFees), cogs: r(cogs*quantity), netProfit: r(netProfit), profitMargin: r(profitMargin), roi: r(roi) }
}

function calculateAmazonFees(input: AmazonInput) {
  const { sellingPrice, cogs, category, sizeCategory, storageCuFt, storageSeason, quantity } = input
  const referralRates: Record<string,number> = { electronics:0.08, beauty:0.08, grocery:0.08, clothing:0.15, home:0.15, kitchen:0.15, books:0.15, toys:0.15, automotive:0.12, sports:0.15, health:0.08, jewelry:0.20, other:0.15 }
  const fulfillmentRates: Record<string,number> = { small_standard:3.06, large_standard_025:3.56, large_standard_05:4.25, large_standard_1:4.75, large_standard_2:5.40, large_standard_3:6.10, small_oversize:10.57, medium_oversize:16.19, large_oversize:22.32 }
  const referralFee = sellingPrice * (referralRates[category] || 0.15)
  const fulfillmentFee = fulfillmentRates[sizeCategory] || 4.75
  const storageFee = storageCuFt * (storageSeason === 'peak' ? 2.40 : 0.78)
  const totalFees = (referralFee + fulfillmentFee + storageFee) * quantity
  const totalCogs = cogs * quantity; const totalRevenue = sellingPrice * quantity
  const netProfit = totalRevenue - totalFees - totalCogs
  return { platform:'Amazon FBA', revenue: r(totalRevenue), fees: { referralFee: r(referralFee*quantity), fulfillmentFee: r(fulfillmentFee*quantity), storageFee: r(storageFee*quantity) }, totalFees: r(totalFees), cogs: r(totalCogs), netProfit: r(netProfit), profitMargin: r(totalRevenue>0?(netProfit/totalRevenue)*100:0), roi: r(totalCogs>0?(netProfit/totalCogs)*100:0) }
}

function calculateShopifyFees(input: ShopifyInput) {
  const { sellingPrice, cogs, plan, thirdPartyGateway, monthlySales, quantity } = input
  const plans: Record<string,{monthly:number;rate:number;flat:number;penalty:number}> = { basic:{monthly:29,rate:0.029,flat:0.30,penalty:0.02}, shopify:{monthly:79,rate:0.026,flat:0.30,penalty:0.01}, advanced:{monthly:299,rate:0.024,flat:0.30,penalty:0.005} }
  const d = plans[plan] || plans['basic']
  const paymentFee = (sellingPrice * d.rate) + d.flat
  const gatewayPenalty = thirdPartyGateway ? sellingPrice * d.penalty : 0
  const monthlyAllocation = d.monthly / (monthlySales > 0 ? monthlySales : 1)
  const totalFees = (paymentFee + gatewayPenalty + monthlyAllocation) * quantity
  const totalCogs = cogs * quantity; const totalRevenue = sellingPrice * quantity
  const netProfit = totalRevenue - totalFees - totalCogs
  return { platform:'Shopify', revenue: r(totalRevenue), fees: { paymentProcessing: r(paymentFee*quantity), gatewayPenalty: r(gatewayPenalty*quantity), monthlyPlanAllocation: r(monthlyAllocation*quantity) }, planName: plan.charAt(0).toUpperCase()+plan.slice(1), planMonthlyCost: d.monthly, totalFees: r(totalFees), cogs: r(totalCogs), netProfit: r(netProfit), profitMargin: r(totalRevenue>0?(netProfit/totalRevenue)*100:0), roi: r(totalCogs>0?(netProfit/totalCogs)*100:0) }
}

function calculateEbayFees(input: EbayInput) {
  const { sellingPrice, shippingPrice, cogs, category, storeSubscription, promotedListing, promotedRate, internationalFee, quantity } = input
  const totalOrderValue = sellingPrice + shippingPrice
  const fvfRates: Record<string,number> = { electronics:0.1235, clothing:0.1235, home:0.1235, collectibles:0.1235, sports:0.1235, toys:0.1235, books:0.1435, music:0.1435, movies:0.1435, business:0.1235, jewelry:0.1505, watches:0.1505, auto_parts:0.1235, other:0.1325 }
  const storeDiscount: Record<string,number> = { none:0, starter:0, basic:0.002, premium:0.005, anchor:0.008, enterprise:0.01 }
  const storeMonthlyCost: Record<string,number> = { none:0, starter:4.95, basic:21.95, premium:59.95, anchor:299.95, enterprise:2999.95 }
  const baseFvfRate = fvfRates[category] || 0.1325
  const effectiveFvfRate = Math.max(baseFvfRate - (storeDiscount[storeSubscription] || 0), 0.04)
  const finalValueFee = totalOrderValue * effectiveFvfRate
  const perOrderFee = 0.30
  const paymentProcessingFee = (totalOrderValue * 0.029) + 0.30
  const promotedFee = promotedListing ? totalOrderValue * ((promotedRate || 5) / 100) : 0
  const intlFee = internationalFee ? totalOrderValue * 0.015 : 0
  const storeMonthly = storeMonthlyCost[storeSubscription] || 0
  const totalFees = (finalValueFee + perOrderFee + paymentProcessingFee + promotedFee + intlFee) * quantity + storeMonthly
  const totalCogs = cogs * quantity
  const totalRevenue = totalOrderValue * quantity
  const netProfit = totalRevenue - totalFees - totalCogs
  return { platform:'eBay', revenue: r(totalRevenue), fees: { finalValueFee: r(finalValueFee*quantity), perOrderFee: r(perOrderFee*quantity), paymentProcessing: r(paymentProcessingFee*quantity), promotedListing: r(promotedFee*quantity), internationalFee: r(intlFee*quantity), storeSubscription: r(storeMonthly) }, totalFees: r(totalFees), cogs: r(totalCogs), netProfit: r(netProfit), profitMargin: r(totalRevenue>0?(netProfit/totalRevenue)*100:0), roi: r(totalCogs>0?(netProfit/totalCogs)*100:0) }
}

// ==================== API ROUTES ====================
app.post('/api/calculate/etsy', async (c) => { try { return c.json({ success:true, data: calculateEtsyFees(await c.req.json()) }) } catch(e:any) { return c.json({ success:false, error:e.message }, 400) } })
app.post('/api/calculate/amazon', async (c) => { try { return c.json({ success:true, data: calculateAmazonFees(await c.req.json()) }) } catch(e:any) { return c.json({ success:false, error:e.message }, 400) } })
app.post('/api/calculate/shopify', async (c) => { try { return c.json({ success:true, data: calculateShopifyFees(await c.req.json()) }) } catch(e:any) { return c.json({ success:false, error:e.message }, 400) } })
app.post('/api/calculate/ebay', async (c) => { try { return c.json({ success:true, data: calculateEbayFees(await c.req.json()) }) } catch(e:any) { return c.json({ success:false, error:e.message }, 400) } })
app.post('/api/calculate/bulk', async (c) => {
  try {
    const { items } = await c.req.json()
    if (!Array.isArray(items) || items.length === 0) return c.json({ success:false, error:'Items array required' }, 400)
    if (items.length > 100) return c.json({ success:false, error:'Maximum 100 items' }, 400)
    const results = items.map((item: any) => {
      try {
        switch(item.platform) {
          case 'etsy': return { success:true, data: calculateEtsyFees(item) }
          case 'amazon': return { success:true, data: calculateAmazonFees(item) }
          case 'shopify': return { success:true, data: calculateShopifyFees(item) }
          case 'ebay': return { success:true, data: calculateEbayFees(item) }
          default: return { success:false, error:'Unknown platform: '+item.platform }
        }
      } catch(e:any) { return { success:false, error:e.message } }
    })
    const ok = results.filter((x:any) => x.success).map((x:any) => x.data)
    const totalProfit = ok.reduce((s:number,d:any) => s + d.netProfit, 0)
    const totalRevenue = ok.reduce((s:number,d:any) => s + d.revenue, 0)
    const totalFees = ok.reduce((s:number,d:any) => s + d.totalFees, 0)
    const totalCogs = ok.reduce((s:number,d:any) => s + d.cogs, 0)
    return c.json({ success:true, data: { results, summary: { totalItems: items.length, successCount: ok.length, totalRevenue: r(totalRevenue), totalFees: r(totalFees), totalCogs: r(totalCogs), totalProfit: r(totalProfit), avgMargin: r(totalRevenue > 0 ? (totalProfit/totalRevenue)*100 : 0), avgRoi: r(totalCogs > 0 ? (totalProfit/totalCogs)*100 : 0) } } })
  } catch(e:any) { return c.json({ success:false, error:e.message }, 400) }
})
app.get('/api/health', (c) => c.json({ status:'ok', version:'3.1.0', name:'ProfitPilot' }))

// ==================== STYLES ====================
const CSS = `*{font-family:'Plus Jakarta Sans',system-ui,sans-serif;margin:0;padding:0;box-sizing:border-box}
:root{--bg:#ffffff;--bg2:#f8fafc;--card:#ffffff;--inp:#f1f5f9;--tx:#0f172a;--tx2:#475569;--txm:#94a3b8;--bd:#e2e8f0;--bdh:#cbd5e1;--sh:0 1px 3px rgba(0,0,0,.06);--shl:0 10px 25px rgba(0,0,0,.06);--ac:#2563eb;--acl:#eff6ff;--acg:rgba(37,99,235,.12)}
.dark{--bg:#0c1222;--bg2:#111827;--card:#1a2332;--inp:#1e293b;--tx:#f1f5f9;--tx2:#94a3b8;--txm:#64748b;--bd:#1e293b;--bdh:#334155;--sh:0 1px 3px rgba(0,0,0,.3);--shl:0 10px 25px rgba(0,0,0,.4);--ac:#3b82f6;--acl:rgba(59,130,246,.1);--acg:rgba(59,130,246,.15)}
body{background:var(--bg);color:var(--tx);transition:background .3s,color .3s;-webkit-font-smoothing:antialiased}
.card{background:var(--card);border:1px solid var(--bd);border-radius:16px;box-shadow:var(--sh);transition:all .3s}.card:hover{box-shadow:var(--shl);border-color:var(--bdh)}
.cf{background:var(--card);border:1px solid var(--bd);border-radius:12px;transition:all .2s}
.im{background:var(--inp);border:1.5px solid var(--bd);color:var(--tx);border-radius:12px;padding:12px 16px;font-size:14px;font-weight:500;width:100%;transition:all .2s;outline:none}
.im:focus{border-color:var(--ac);box-shadow:0 0 0 3px var(--acg)}.im::placeholder{color:var(--txm)}.im:disabled{opacity:.5;cursor:not-allowed}
select.im{cursor:pointer;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='20' height='20' viewBox='0 0 24 24' fill='none' stroke='%2394a3b8' stroke-width='2'%3E%3Cpath d='M6 9l6 6 6-6'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 12px center;padding-right:40px}
select.im option{background:var(--card);color:var(--tx)}
.bp{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;border:none;border-radius:12px;padding:14px 28px;font-weight:700;font-size:15px;cursor:pointer;transition:all .2s;box-shadow:0 4px 12px rgba(37,99,235,.3)}.bp:hover{transform:translateY(-1px);box-shadow:0 6px 20px rgba(37,99,235,.4)}.bp:disabled{opacity:.5;cursor:not-allowed;transform:none}
.bs{background:var(--inp);color:var(--tx);border:1.5px solid var(--bd);border-radius:12px;padding:10px 20px;font-weight:600;font-size:13px;cursor:pointer;transition:all .2s}.bs:hover{border-color:var(--ac);color:var(--ac)}
.bd{background:#fef2f2;color:#dc2626;border:1.5px solid #fecaca;border-radius:12px;padding:10px 20px;font-weight:600;font-size:13px;cursor:pointer;transition:all .2s}.dark .bd{background:rgba(220,38,38,.1);border-color:rgba(220,38,38,.3)}.bd:hover{background:#dc2626;color:#fff}
.tb{padding:10px 20px;border-radius:10px;font-weight:600;font-size:13px;cursor:pointer;transition:all .2s;border:1.5px solid transparent;background:transparent;color:var(--tx2);white-space:nowrap}.tb:hover{background:var(--acl);color:var(--ac)}.tb.active{background:var(--ac);color:#fff;border-color:var(--ac);box-shadow:0 4px 12px rgba(37,99,235,.3)}
.fbt{height:6px;border-radius:3px;background:var(--inp);overflow:hidden}.fbf{height:100%;border-radius:3px;transition:width .6s cubic-bezier(.4,0,.2,1)}
.pu{color:#059669}.pd{color:#dc2626}
.badge{display:inline-flex;align-items:center;gap:6px;padding:6px 14px;border-radius:100px;font-size:12px;font-weight:600}
.bf{background:var(--inp);color:var(--tx2)}.bpro{background:linear-gradient(135deg,#eff6ff,#dbeafe);color:#2563eb}.bbiz{background:linear-gradient(135deg,#ecfdf5,#d1fae5);color:#059669}
.dark .bpro{background:rgba(37,99,235,.15)}.dark .bbiz{background:rgba(5,150,105,.15)}
.tt{width:48px;height:26px;border-radius:13px;background:var(--bd);position:relative;cursor:pointer;transition:background .3s;border:none;flex-shrink:0}
.tt::after{content:'';position:absolute;width:20px;height:20px;border-radius:50%;background:#fff;top:3px;left:3px;transition:transform .3s;box-shadow:0 1px 3px rgba(0,0,0,.2)}
.dark .tt{background:var(--ac)}.dark .tt::after{transform:translateX(22px)}
.ci{display:flex;align-items:center;gap:8px;padding:8px 0;font-size:14px;color:var(--tx2)}.ci i{color:#059669;font-size:12px;width:18px;height:18px;display:flex;align-items:center;justify-content:center;background:#ecfdf5;border-radius:50%}.dark .ci i{background:rgba(16,185,129,.15)}
.sc{text-align:center;padding:20px;border-radius:14px;background:var(--bg2);border:1px solid var(--bd)}
.fsh h4{font-size:13px;font-weight:700;text-transform:uppercase;letter-spacing:.05em;color:var(--tx);margin-bottom:16px}
.fl{display:block;font-size:13px;color:var(--tx2);text-decoration:none;padding:4px 0;transition:color .2s}.fl:hover{color:var(--ac)}
.nl{font-size:14px;font-weight:500;color:var(--tx2);text-decoration:none;transition:color .2s;padding:8px 14px;border-radius:8px}.nl:hover{color:var(--ac);background:var(--acl)}
.pbs{background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;font-size:9px;font-weight:700;padding:2px 6px;border-radius:4px;margin-left:6px;text-transform:uppercase}
.toast{position:fixed;bottom:24px;right:24px;padding:16px 24px;border-radius:14px;font-size:14px;font-weight:600;z-index:200;animation:sU .3s ease;box-shadow:var(--shl)}.ts{background:#059669;color:#fff}.te{background:#dc2626;color:#fff}.tw{background:#d97706;color:#fff}
@keyframes sU{from{opacity:0;transform:translateY(20px)}to{opacity:1;transform:translateY(0)}}
.mo{display:none;position:fixed;top:0;left:0;width:100%;height:100%;background:rgba(0,0,0,.5);z-index:100;backdrop-filter:blur(4px)}
.mc{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);width:90%;max-height:90vh;overflow-y:auto}
.si{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;border-radius:10px;border:1px solid var(--bd);margin-bottom:6px;transition:all .2s;cursor:pointer}.si:hover{border-color:var(--ac);background:var(--acl)}
.hi{padding:12px 14px;border-radius:10px;border:1px solid var(--bd);margin-bottom:6px;transition:all .2s}.hi:hover{border-color:var(--ac)}
.pr{width:100%;height:6px;border-radius:3px;background:var(--inp);overflow:hidden;margin-top:6px}.prf{height:100%;border-radius:3px;transition:width .5s ease}
::-webkit-scrollbar{width:6px}::-webkit-scrollbar-track{background:var(--bg2)}::-webkit-scrollbar-thumb{background:var(--txm);border-radius:3px}
@media(max-width:768px){.smob{position:sticky;bottom:0;z-index:40}}
.ain{animation:fU .5s ease forwards;opacity:0}@keyframes fU{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:translateY(0)}}
.cbm{width:18px;height:18px;accent-color:var(--ac);cursor:pointer}
.hg{position:absolute;width:500px;height:500px;border-radius:50%;filter:blur(120px);opacity:.08;pointer-events:none}.dark .hg{opacity:.12}`

// ==================== HTML SHELL ====================
const shell = (title: string, content: string) => `<!DOCTYPE html>
<html lang="en" class="light">
<head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1.0">
<title>${title} - ProfitPilot</title>
<meta name="description" content="ProfitPilot - The most accurate e-commerce profit calculator for Etsy, Amazon, Shopify & eBay sellers.">
<link rel="icon" href="data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><text y='.9em' font-size='90'>&#x2708;</text></svg>">
<script src="https://cdn.tailwindcss.com"></script>
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
<link href="https://cdn.jsdelivr.net/npm/@fortawesome/fontawesome-free@6.5.0/css/all.min.css" rel="stylesheet">
<script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.2/jspdf.umd.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf-autotable/3.8.4/jspdf.plugin.autotable.min.js"></script>
<script>
tailwind.config={darkMode:'class',theme:{extend:{fontFamily:{sans:['Plus Jakarta Sans','system-ui','sans-serif']}}}}
</script>
<style>${CSS}</style>
</head>
<body>${content}</body></html>`

// =============== NAVBAR COMPONENT ===============
const navbar = (active:string='') => `
<nav style="background:var(--bg);border-bottom:1px solid var(--bd);position:sticky;top:0;z-index:50;backdrop-filter:blur(12px)">
  <div style="max-width:1200px;margin:0 auto;padding:0 24px;height:64px;display:flex;align-items:center;justify-content:space-between">
    <a href="/" style="display:flex;align-items:center;gap:10px;text-decoration:none">
      <div style="width:36px;height:36px;background:linear-gradient(135deg,#2563eb,#1d4ed8);border-radius:10px;display:flex;align-items:center;justify-content:center"><i class="fas fa-paper-plane" style="color:#fff;font-size:15px"></i></div>
      <span style="font-size:20px;font-weight:800;color:var(--tx);letter-spacing:-.02em">Profit<span style="color:#2563eb">Pilot</span></span>
    </a>
    <div class="hidden md:flex items-center gap-1">
      <a href="/" class="nl ${active==='calc'?'font-bold':''}">Calculator</a>
      <a href="/features" class="nl ${active==='feat'?'font-bold':''}">Features</a>
      <a href="/pricing" class="nl ${active==='price'?'font-bold':''}">Pricing</a>
      <a href="/about" class="nl ${active==='about'?'font-bold':''}">About</a>
      <a href="/contact" class="nl ${active==='contact'?'font-bold':''}">Contact</a>
    </div>
    <div class="flex items-center gap-3">
      <div id="nb" class="badge bf" style="cursor:pointer" onclick="showUpgrade('See all plans')"><i class="fas fa-user" style="font-size:10px"></i> <span id="nbt">Free</span></div>
      <button onclick="togTheme()" class="tt" aria-label="Toggle theme"></button>
      <button class="md:hidden" onclick="document.getElementById('mm').classList.toggle('hidden')" style="background:none;border:none;color:var(--tx);font-size:20px;cursor:pointer"><i class="fas fa-bars"></i></button>
    </div>
  </div>
  <div id="mm" class="hidden md:hidden" style="padding:0 24px 16px;border-top:1px solid var(--bd)">
    <a href="/" class="nl block py-2">Calculator</a><a href="/features" class="nl block py-2">Features</a><a href="/pricing" class="nl block py-2">Pricing</a><a href="/about" class="nl block py-2">About</a><a href="/contact" class="nl block py-2">Contact</a>
  </div>
</nav>`

// =============== FOOTER COMPONENT ===============
const footer = `
<footer style="background:var(--bg2);border-top:1px solid var(--bd);margin-top:48px">
  <div style="max-width:1200px;margin:0 auto;padding:48px 24px">
    <div class="grid grid-cols-2 md:grid-cols-5 gap-8">
      <div class="col-span-2 md:col-span-1">
        <div style="display:flex;align-items:center;gap:10px;margin-bottom:12px">
          <div style="width:32px;height:32px;background:linear-gradient(135deg,#2563eb,#1d4ed8);border-radius:8px;display:flex;align-items:center;justify-content:center"><i class="fas fa-paper-plane" style="color:#fff;font-size:12px"></i></div>
          <span style="font-size:17px;font-weight:800">Profit<span style="color:#2563eb">Pilot</span></span>
        </div>
        <p style="font-size:12px;color:var(--txm);line-height:1.6;max-width:200px">The most accurate e-commerce profit calculator. Trusted by sellers worldwide.</p>
      </div>
      <div class="fsh"><h4>Product</h4><a href="/" class="fl">Calculator</a><a href="/features" class="fl">Features</a><a href="/pricing" class="fl">Pricing</a><a href="#" class="fl">Chrome Extension</a><a href="#" class="fl">API Access</a></div>
      <div class="fsh"><h4>Platforms</h4><a href="/" class="fl">Etsy Calculator</a><a href="/" class="fl">Amazon FBA</a><a href="/" class="fl">Shopify</a><a href="/" class="fl">eBay Calculator</a></div>
      <div class="fsh"><h4>Resources</h4><a href="/about" class="fl">About Us</a><a href="#" class="fl">Blog</a><a href="#" class="fl">Help Center</a><a href="/contact" class="fl">Contact</a><a href="#" class="fl">Affiliate Program</a></div>
      <div class="fsh"><h4>Legal</h4><a href="/privacy" class="fl">Privacy Policy</a><a href="/terms" class="fl">Terms of Service</a><a href="#" class="fl">Cookie Policy</a><a href="#" class="fl">Disclaimer</a></div>
    </div>
    <div style="border-top:1px solid var(--bd);margin-top:40px;padding-top:24px;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:16px">
      <p style="font-size:12px;color:var(--txm)">&copy; 2026 ProfitPilot. All rights reserved.</p>
      <div style="display:flex;gap:16px">
        <a href="#" style="color:var(--txm);font-size:16px"><i class="fab fa-twitter"></i></a>
        <a href="#" style="color:var(--txm);font-size:16px"><i class="fab fa-youtube"></i></a>
        <a href="#" style="color:var(--txm);font-size:16px"><i class="fab fa-instagram"></i></a>
        <a href="#" style="color:var(--txm);font-size:16px"><i class="fab fa-linkedin"></i></a>
        <a href="#" style="color:var(--txm);font-size:16px"><i class="fab fa-tiktok"></i></a>
      </div>
    </div>
  </div>
</footer>`

// =============== MAIN PAGE ===============
app.get('/', (c) => c.html(shell('Profit Calculator', `
${navbar('calc')}
<div style="max-width:1200px;margin:0 auto;padding:0 24px">

<!-- HERO -->
<section style="padding:48px 0 32px;text-align:center;position:relative;overflow:hidden">
  <div class="hg" style="background:#2563eb;top:-200px;left:50%;transform:translateX(-50%)"></div>
  <div class="ain" style="animation-delay:.1s"><div class="badge" style="background:var(--acl);color:var(--ac);margin-bottom:20px;display:inline-flex"><i class="fas fa-bolt" style="font-size:10px"></i> Trusted by 10,000+ sellers worldwide</div></div>
  <h1 class="ain" style="font-size:clamp(32px,5vw,56px);font-weight:800;line-height:1.1;letter-spacing:-.03em;margin-bottom:16px;animation-delay:.2s">Know Your <span style="color:#2563eb">Real Profit</span><br>Before You Sell</h1>
  <p class="ain" style="font-size:18px;color:var(--tx2);max-width:600px;margin:0 auto 32px;line-height:1.6;animation-delay:.3s">The most accurate fee calculator for Etsy, Amazon, Shopify & eBay. Stop guessing, start profiting.</p>
  <div class="ain flex flex-wrap justify-center gap-4 mb-8" style="animation-delay:.4s">
    <div class="sc" style="min-width:120px"><div style="font-size:28px;font-weight:800;color:#2563eb">4</div><div style="font-size:12px;color:var(--txm);margin-top:2px">Platforms</div></div>
    <div class="sc" style="min-width:120px"><div style="font-size:28px;font-weight:800;color:#059669">20+</div><div style="font-size:12px;color:var(--txm);margin-top:2px">Fee Types</div></div>
    <div class="sc" style="min-width:120px"><div style="font-size:28px;font-weight:800;color:#d97706">Instant</div><div style="font-size:12px;color:var(--txm);margin-top:2px">Results</div></div>
    <div class="sc" style="min-width:120px"><div style="font-size:28px;font-weight:800;color:#7c3aed">Free</div><div style="font-size:12px;color:var(--txm);margin-top:2px">Forever</div></div>
  </div>
</section>

<!-- CALCULATOR -->
<section id="calculator" style="padding:0 0 48px">
  <div style="display:flex;justify-content:center;margin-bottom:28px;overflow-x:auto;padding:4px 0">
    <div style="display:inline-flex;gap:6px;padding:6px;background:var(--bg2);border:1px solid var(--bd);border-radius:14px">
      <button onclick="swP('etsy')" id="tab-etsy" class="tb active"><i class="fab fa-etsy mr-1.5"></i>Etsy</button>
      <button onclick="swP('amazon')" id="tab-amazon" class="tb"><i class="fab fa-amazon mr-1.5"></i>Amazon</button>
      <button onclick="swP('shopify')" id="tab-shopify" class="tb"><i class="fab fa-shopify mr-1.5"></i>Shopify</button>
      <button onclick="swP('ebay')" id="tab-ebay" class="tb"><i class="fab fa-ebay mr-1.5"></i>eBay</button>
    </div>
  </div>

  <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">
    <div class="lg:col-span-3">
      <div class="card" style="padding:28px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:24px">
          <div style="width:40px;height:40px;background:var(--acl);border-radius:10px;display:flex;align-items:center;justify-content:center"><i class="fas fa-sliders-h" style="color:var(--ac);font-size:16px"></i></div>
          <div><h3 style="font-size:16px;font-weight:700">Input Details</h3><p id="plbl" style="font-size:12px;color:var(--txm)">Etsy Fee Calculator</p></div>
        </div>

        <!-- ETSY -->
        <div id="form-etsy" class="space-y-4">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Selling Price ($)</label><input type="number" id="e-p" value="55" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Shipping Price ($)</label><input type="number" id="e-sh" value="5" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Cost of Goods ($)</label><input type="number" id="e-c" value="20" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Quantity</label><input type="number" id="e-q" value="1" min="1" class="im"></div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Offsite Ads</label><select id="e-oa" class="im"><option value="none">None</option><option value="optional">Optional (15%)</option><option value="mandatory">Mandatory (12%)</option></select></div>
            <div style="display:flex;align-items:flex-end"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:12px 16px;border-radius:12px;background:var(--inp);border:1.5px solid var(--bd);width:100%;font-size:13px;font-weight:500;color:var(--tx2)"><input type="checkbox" id="e-cc" class="cbm">Currency Conv.</label></div>
            <div style="display:flex;align-items:flex-end"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:12px 16px;border-radius:12px;background:var(--inp);border:1.5px solid var(--bd);width:100%;font-size:13px;font-weight:500;color:var(--tx2)"><input type="checkbox" id="e-ep" class="cbm">Etsy Plus</label></div>
          </div>
        </div>

        <!-- AMAZON -->
        <div id="form-amazon" class="space-y-4 hidden">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Selling Price ($)</label><input type="number" id="a-p" value="40" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Cost of Goods ($)</label><input type="number" id="a-c" value="10" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Category</label><select id="a-cat" class="im"><option value="electronics">Electronics (8%)</option><option value="beauty">Beauty (8%)</option><option value="grocery">Grocery (8%)</option><option value="health">Health (8%)</option><option value="automotive">Automotive (12%)</option><option value="clothing">Clothing (15%)</option><option value="home" selected>Home & Kitchen (15%)</option><option value="books">Books (15%)</option><option value="toys">Toys (15%)</option><option value="sports">Sports (15%)</option><option value="jewelry">Jewelry (20%)</option><option value="other">Other (15%)</option></select></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Size & Weight</label><select id="a-sz" class="im"><option value="small_standard">Small Std ($3.06)</option><option value="large_standard_025">Large Std 0-0.25lb ($3.56)</option><option value="large_standard_05">Large Std 0.25-0.5lb ($4.25)</option><option value="large_standard_1" selected>Large Std 0.5-1lb ($4.75)</option><option value="large_standard_2">Large Std 1-2lb ($5.40)</option><option value="large_standard_3">Large Std 2-3lb ($6.10)</option><option value="small_oversize">Small Oversize ($10.57)</option><option value="medium_oversize">Med Oversize ($16.19)</option><option value="large_oversize">Large Oversize ($22.32)</option></select></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Storage (cu ft)</label><input type="number" id="a-st" value="0.5" step="0.1" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Storage Season</label><select id="a-ss" class="im"><option value="standard">Jan-Sep ($0.78/cu ft)</option><option value="peak">Oct-Dec Peak ($2.40/cu ft)</option></select></div>
          </div>
          <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Quantity</label><input type="number" id="a-q" value="1" min="1" class="im" style="max-width:200px"></div>
        </div>

        <!-- SHOPIFY -->
        <div id="form-shopify" class="space-y-4 hidden">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Selling Price ($)</label><input type="number" id="s-p" value="75" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Cost of Goods ($)</label><input type="number" id="s-c" value="25" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Shopify Plan</label><select id="s-pl" class="im"><option value="basic" selected>Basic ($29/mo+2.9%+$0.30)</option><option value="shopify">Shopify ($79/mo+2.6%+$0.30)</option><option value="advanced">Advanced ($299/mo+2.4%+$0.30)</option></select></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Monthly Sales Volume</label><input type="number" id="s-ms" value="50" min="1" class="im"></div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div style="display:flex;align-items:flex-end"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:12px 16px;border-radius:12px;background:var(--inp);border:1.5px solid var(--bd);width:100%;font-size:13px;font-weight:500;color:var(--tx2)"><input type="checkbox" id="s-gw" class="cbm">3rd Party Gateway</label></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Quantity</label><input type="number" id="s-q" value="1" min="1" class="im"></div>
          </div>
        </div>

        <!-- EBAY -->
        <div id="form-ebay" class="space-y-4 hidden">
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Selling Price ($)</label><input type="number" id="b-p" value="45" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Shipping Price ($)</label><input type="number" id="b-sh" value="5" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Cost of Goods ($)</label><input type="number" id="b-c" value="15" step="0.01" min="0" class="im"></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Category</label><select id="b-cat" class="im"><option value="electronics">Electronics (12.35%)</option><option value="clothing">Clothing (12.35%)</option><option value="home" selected>Home & Garden (12.35%)</option><option value="collectibles">Collectibles (12.35%)</option><option value="sports">Sports (12.35%)</option><option value="toys">Toys (12.35%)</option><option value="books">Books & Media (14.35%)</option><option value="music">Music (14.35%)</option><option value="jewelry">Jewelry (15.05%)</option><option value="watches">Watches (15.05%)</option><option value="auto_parts">Auto Parts (12.35%)</option><option value="business">Business (12.35%)</option><option value="other">Other (13.25%)</option></select></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Store Subscription</label><select id="b-sub" class="im"><option value="none">No Store</option><option value="starter">Starter ($4.95/mo)</option><option value="basic">Basic ($21.95/mo)</option><option value="premium">Premium ($59.95/mo)</option><option value="anchor">Anchor ($299.95/mo)</option><option value="enterprise">Enterprise ($2,999.95/mo)</option></select></div>
            <div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Quantity</label><input type="number" id="b-q" value="1" min="1" class="im"></div>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div style="display:flex;align-items:flex-end"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:12px 16px;border-radius:12px;background:var(--inp);border:1.5px solid var(--bd);width:100%;font-size:13px;font-weight:500;color:var(--tx2)"><input type="checkbox" id="b-pr" class="cbm" onchange="document.getElementById('b-prw').style.display=this.checked?'block':'none'">Promoted Listing</label></div>
            <div style="display:flex;align-items:flex-end"><label style="display:flex;align-items:center;gap:8px;cursor:pointer;padding:12px 16px;border-radius:12px;background:var(--inp);border:1.5px solid var(--bd);width:100%;font-size:13px;font-weight:500;color:var(--tx2)"><input type="checkbox" id="b-il" class="cbm">International Fee (1.5%)</label></div>
          </div>
          <div id="b-prw" style="display:none"><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Ad Rate (%)</label><input type="number" id="b-prt" value="5" min="1" max="100" step="0.5" class="im" style="max-width:200px"></div>
        </div>

        <button onclick="calc()" class="bp w-full mt-6 flex items-center justify-center gap-2"><i class="fas fa-calculator"></i> Calculate Profit</button>
        <div style="margin-top:16px;text-align:center"><button onclick="togBulk()" class="bs" style="font-size:12px"><i class="fas fa-layer-group mr-1"></i> Bulk Calculator <span class="pbs">PRO</span></button></div>
      </div>

      <!-- BULK PANEL -->
      <div id="bulkP" class="card hidden" style="padding:28px;margin-top:16px">
        <div style="display:flex;align-items:center;gap:12px;margin-bottom:20px">
          <div style="width:40px;height:40px;background:#ede9fe;border-radius:10px;display:flex;align-items:center;justify-content:center"><i class="fas fa-layer-group" style="color:#7c3aed;font-size:16px"></i></div>
          <div><h3 style="font-size:16px;font-weight:700">Bulk Calculator</h3><p style="font-size:12px;color:var(--txm)">Up to 100 items at once</p></div>
          <span class="pbs">PRO+</span>
        </div>
        <p style="font-size:13px;color:var(--tx2);margin-bottom:16px">Format: <code style="background:var(--inp);padding:2px 6px;border-radius:4px;font-size:12px">platform, price, cogs, qty</code></p>
        <textarea id="bcsv" class="im" rows="6" placeholder="etsy, 55, 20, 1&#10;amazon, 40, 10, 2&#10;shopify, 75, 25, 1&#10;ebay, 45, 15, 3" style="font-family:monospace;font-size:13px;resize:vertical"></textarea>
        <button onclick="calcBulk()" class="bp w-full" style="margin-top:12px"><i class="fas fa-calculator mr-1"></i> Calculate All</button>
        <div id="bulkR" style="margin-top:16px"></div>
      </div>
    </div>

    <!-- RESULTS -->
    <div class="lg:col-span-2 smob">
      <div id="rp" class="card" style="padding:28px">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:24px">
          <div style="display:flex;align-items:center;gap:12px">
            <div style="width:40px;height:40px;background:#ecfdf5;border-radius:10px;display:flex;align-items:center;justify-content:center"><i class="fas fa-chart-pie" style="color:#059669;font-size:16px"></i></div>
            <div><h3 style="font-size:16px;font-weight:700">Results</h3><p style="font-size:12px;color:var(--txm)">Profit Breakdown</p></div>
          </div>
          <div style="display:flex;gap:6px">
            <button onclick="saveProd()" id="btnSv" class="bs hidden" style="padding:8px 14px"><i class="fas fa-bookmark mr-1"></i>Save</button>
            <button onclick="expPDF()" id="btnPdf" class="bs hidden" style="padding:8px 14px"><i class="fas fa-download mr-1"></i>PDF</button>
          </div>
        </div>
        <div id="rph" style="text-align:center;padding:48px 0">
          <div style="width:64px;height:64px;margin:0 auto 16px;background:var(--bg2);border-radius:16px;display:flex;align-items:center;justify-content:center"><i class="fas fa-paper-plane" style="color:var(--txm);font-size:24px"></i></div>
          <p style="font-size:14px;color:var(--txm)">Enter details and click <strong>Calculate Profit</strong></p>
        </div>
        <div id="rc" class="hidden" style="display:none">
          <div id="pc" style="text-align:center;padding:24px;border-radius:14px;background:var(--bg2);border:1px solid var(--bd);margin-bottom:16px">
            <p style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--txm);margin-bottom:4px">Net Profit</p>
            <p id="rProfit" style="font-size:40px;font-weight:800;letter-spacing:-.02em">$0.00</p>
            <div style="display:flex;justify-content:center;gap:24px;margin-top:12px">
              <div><p style="font-size:10px;font-weight:600;text-transform:uppercase;color:var(--txm)">Margin</p><p id="rMarg" style="font-size:15px;font-weight:700">0%</p></div>
              <div style="width:1px;background:var(--bd)"></div>
              <div><p style="font-size:10px;font-weight:600;text-transform:uppercase;color:var(--txm)">ROI</p><p id="rRoi" style="font-size:15px;font-weight:700">0%</p></div>
            </div>
          </div>
          <div class="grid grid-cols-3 gap-3" style="margin-bottom:16px">
            <div class="cf" style="padding:12px;text-align:center"><p style="font-size:10px;color:var(--txm);font-weight:600">Revenue</p><p id="rRev" style="font-size:14px;font-weight:700;color:#2563eb">$0</p></div>
            <div class="cf" style="padding:12px;text-align:center"><p style="font-size:10px;color:var(--txm);font-weight:600">Fees</p><p id="rFees" style="font-size:14px;font-weight:700;color:#d97706">$0</p></div>
            <div class="cf" style="padding:12px;text-align:center"><p style="font-size:10px;color:var(--txm);font-weight:600">COGS</p><p id="rCogs" style="font-size:14px;font-weight:700;color:#dc2626">$0</p></div>
          </div>
          <div class="cf" style="padding:16px;margin-bottom:16px"><canvas id="chart1" height="200"></canvas></div>
          <div id="feeD"></div>
        </div>
      </div>
    </div>
  </div>

  <!-- SAVED & HISTORY -->
  <div class="grid grid-cols-1 lg:grid-cols-2 gap-6" style="margin-top:24px">
    <div class="card" style="padding:24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:36px;height:36px;background:#ede9fe;border-radius:10px;display:flex;align-items:center;justify-content:center"><i class="fas fa-bookmark" style="color:#7c3aed;font-size:14px"></i></div>
          <div><h3 style="font-size:15px;font-weight:700">Saved Products</h3><p id="svCnt" style="font-size:11px;color:var(--txm)">0 / 5 (Free)</p></div>
        </div>
        <button onclick="clrSaved()" class="bd" style="padding:6px 12px;font-size:11px"><i class="fas fa-trash mr-1"></i>Clear</button>
      </div>
      <div style="margin-bottom:8px"><div class="pr"><div id="svProg" class="prf" style="width:0%;background:#7c3aed"></div></div></div>
      <div id="svList" style="max-height:300px;overflow-y:auto"><div style="text-align:center;padding:24px 0;font-size:13px;color:var(--txm)"><i class="fas fa-inbox mr-1"></i>No saved products yet</div></div>
    </div>
    <div class="card" style="padding:24px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:16px">
        <div style="display:flex;align-items:center;gap:10px">
          <div style="width:36px;height:36px;background:#e0f2fe;border-radius:10px;display:flex;align-items:center;justify-content:center"><i class="fas fa-history" style="color:#0284c7;font-size:14px"></i></div>
          <div><h3 style="font-size:15px;font-weight:700">Calculation History</h3><p id="hCnt" style="font-size:11px;color:var(--txm)">Last 10 (Free)</p></div>
        </div>
        <button onclick="clrHist()" class="bd" style="padding:6px 12px;font-size:11px"><i class="fas fa-trash mr-1"></i>Clear</button>
      </div>
      <div id="hList" style="max-height:300px;overflow-y:auto"><div style="text-align:center;padding:24px 0;font-size:13px;color:var(--txm)"><i class="fas fa-clock mr-1"></i>No calculations yet</div></div>
    </div>
  </div>

  <!-- PLAN BAR -->
  <div class="card" style="padding:16px 24px;margin-top:24px;display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px">
    <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
      <div id="pbb" class="badge bf"><i class="fas fa-user"></i> <span id="pbn">Free Plan</span></div>
      <span id="pbPdf" style="font-size:12px;color:var(--txm)"><i class="fas fa-file-pdf mr-1"></i>PDF: 5/5 left</span>
      <span id="pbSv" style="font-size:12px;color:var(--txm)"><i class="fas fa-bookmark mr-1"></i>Saved: 0/5</span>
      <span id="pbH" style="font-size:12px;color:var(--txm)"><i class="fas fa-history mr-1"></i>History: last 10</span>
    </div>
    <button onclick="showUpgrade('Unlock premium features')" id="btnUpg" class="bp" style="padding:8px 20px;font-size:12px"><i class="fas fa-arrow-up mr-1"></i>Upgrade</button>
  </div>
</section>

<!-- UPGRADE MODAL -->
<div id="uModal" class="mo" onclick="if(event.target===this)hideUpgrade()">
  <div class="mc card" style="max-width:520px">
    <div style="padding:32px">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <h3 style="font-size:22px;font-weight:800">Upgrade Your Plan</h3>
        <button onclick="hideUpgrade()" style="background:none;border:none;color:var(--txm);font-size:20px;cursor:pointer"><i class="fas fa-times"></i></button>
      </div>
      <p id="uReason" style="font-size:14px;color:var(--tx2);margin-bottom:24px;line-height:1.6"></p>
      <div style="padding:14px 18px;border-radius:12px;background:var(--bg2);border:1px solid var(--bd);margin-bottom:20px"><i class="fas fa-info-circle" style="color:var(--ac);margin-right:8px"></i><span style="font-size:13px;color:var(--tx2)">Current: <strong id="uCur">Free</strong></span></div>
      <div class="space-y-4">
        <div onclick="selPlan('pro')" id="mPro" style="cursor:pointer;padding:20px;border-radius:14px;border:2px solid var(--bd);transition:all .2s">
          <div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:700;color:#2563eb">Pro Plan</span><span style="font-size:20px;font-weight:800">$9.99<span style="font-size:12px;font-weight:500;color:var(--txm)">/mo</span></span></div>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:11px;background:var(--acl);color:var(--ac);padding:3px 8px;border-radius:6px;font-weight:600">Unlimited PDFs</span><span style="font-size:11px;background:var(--acl);color:var(--ac);padding:3px 8px;border-radius:6px;font-weight:600">100 Saved</span><span style="font-size:11px;background:var(--acl);color:var(--ac);padding:3px 8px;border-radius:6px;font-weight:600">30-Day History</span><span style="font-size:11px;background:var(--acl);color:var(--ac);padding:3px 8px;border-radius:6px;font-weight:600">Bulk Calc</span></div>
        </div>
        <div onclick="selPlan('business')" id="mBiz" style="cursor:pointer;padding:20px;border-radius:14px;border:2px solid var(--bd);transition:all .2s">
          <div style="display:flex;justify-content:space-between;align-items:center"><span style="font-size:16px;font-weight:700;color:#059669">Business Plan</span><span style="font-size:20px;font-weight:800">$29.99<span style="font-size:12px;font-weight:500;color:var(--txm)">/mo</span></span></div>
          <div style="margin-top:10px;display:flex;flex-wrap:wrap;gap:6px"><span style="font-size:11px;background:#ecfdf5;color:#059669;padding:3px 8px;border-radius:6px;font-weight:600">Everything in Pro</span><span style="font-size:11px;background:#ecfdf5;color:#059669;padding:3px 8px;border-radius:6px;font-weight:600">Unlimited Saves</span><span style="font-size:11px;background:#ecfdf5;color:#059669;padding:3px 8px;border-radius:6px;font-weight:600">1-Year History</span><span style="font-size:11px;background:#ecfdf5;color:#059669;padding:3px 8px;border-radius:6px;font-weight:600">Team+API</span></div>
        </div>
      </div>
      <button onclick="actPlan()" id="btnAct" class="bp w-full" style="margin-top:24px"><i class="fas fa-rocket mr-2"></i>Activate Plan (Demo)</button>
      <p style="text-align:center;font-size:11px;color:var(--txm);margin-top:12px">Demo mode. Production connects to Stripe.</p>
      <div id="dwnSec" style="display:none;margin-top:16px;text-align:center"><button onclick="dwnPlan()" style="background:none;border:none;color:var(--txm);font-size:12px;cursor:pointer;text-decoration:underline">Downgrade to Free</button></div>
    </div>
  </div>
</div>

<!-- HOW IT WORKS + FEATURES + PRICING + FAQ sections -->
<section style="padding:64px 0"><div style="text-align:center;margin-bottom:40px"><div class="badge" style="background:var(--acl);color:var(--ac);margin-bottom:12px">How It Works</div><h2 style="font-size:32px;font-weight:800">Three Simple Steps</h2></div>
<div class="grid grid-cols-1 md:grid-cols-3 gap-6">
<div class="card" style="padding:32px;text-align:center"><div style="width:56px;height:56px;background:linear-gradient(135deg,#eff6ff,#dbeafe);border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 16px"><span style="font-size:24px;font-weight:800;color:#2563eb">1</span></div><h4 style="font-size:16px;font-weight:700;margin-bottom:8px">Select Platform</h4><p style="font-size:13px;color:var(--tx2);line-height:1.6">Etsy, Amazon, Shopify, or eBay.</p></div>
<div class="card" style="padding:32px;text-align:center"><div style="width:56px;height:56px;background:linear-gradient(135deg,#ecfdf5,#d1fae5);border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 16px"><span style="font-size:24px;font-weight:800;color:#059669">2</span></div><h4 style="font-size:16px;font-weight:700;margin-bottom:8px">Enter Details</h4><p style="font-size:13px;color:var(--tx2);line-height:1.6">Price, costs, platform settings.</p></div>
<div class="card" style="padding:32px;text-align:center"><div style="width:56px;height:56px;background:linear-gradient(135deg,#fef3c7,#fde68a);border-radius:14px;display:flex;align-items:center;justify-content:center;margin:0 auto 16px"><span style="font-size:24px;font-weight:800;color:#d97706">3</span></div><h4 style="font-size:16px;font-weight:700;margin-bottom:8px">See Your Profit</h4><p style="font-size:13px;color:var(--tx2);line-height:1.6">Instant fee breakdown and ROI.</p></div>
</div></section>

<!-- PRICING -->
<section style="padding:64px 0"><div style="text-align:center;margin-bottom:40px"><div class="badge" style="background:#fef3c7;color:#d97706;margin-bottom:12px"><i class="fas fa-tag" style="font-size:10px"></i> Pricing</div><h2 style="font-size:32px;font-weight:800">Simple, Transparent Pricing</h2></div>
<div class="grid grid-cols-1 md:grid-cols-3 gap-6" style="max-width:960px;margin:0 auto">
<div class="card" style="padding:32px"><p style="font-size:13px;font-weight:700;color:var(--txm);text-transform:uppercase">Free</p><p style="font-size:40px;font-weight:800;margin:8px 0 4px">$0</p><p style="font-size:13px;color:var(--txm);margin-bottom:24px">Free forever</p><div class="ci"><i class="fas fa-check"></i><span>All 4 platforms</span></div><div class="ci"><i class="fas fa-check"></i><span>5 PDF exports/mo</span></div><div class="ci"><i class="fas fa-check"></i><span>5 saved products</span></div><div class="ci"><i class="fas fa-check"></i><span>10 history items</span></div><div class="ci"><i class="fas fa-check"></i><span>Light & dark mode</span></div><button class="bs w-full" style="margin-top:24px">Current Plan</button></div>
<div class="card" style="padding:32px;border-color:#2563eb;position:relative;box-shadow:0 0 0 1px #2563eb,0 10px 25px rgba(37,99,235,.15)"><div style="position:absolute;top:-12px;left:50%;transform:translateX(-50%);background:linear-gradient(135deg,#2563eb,#1d4ed8);color:#fff;font-size:11px;font-weight:700;padding:4px 16px;border-radius:100px">MOST POPULAR</div><p style="font-size:13px;font-weight:700;color:#2563eb;text-transform:uppercase">Pro</p><p style="font-size:40px;font-weight:800;margin:8px 0 4px">$9.99</p><p style="font-size:13px;color:var(--txm);margin-bottom:24px">per month</p><div class="ci"><i class="fas fa-check"></i><span>Everything in Free</span></div><div class="ci"><i class="fas fa-check"></i><span>Bulk calc (100 items)</span></div><div class="ci"><i class="fas fa-check"></i><span>Unlimited PDFs</span></div><div class="ci"><i class="fas fa-check"></i><span>100 saved products</span></div><div class="ci"><i class="fas fa-check"></i><span>30-day history</span></div><div class="ci"><i class="fas fa-check"></i><span>AI optimization</span></div><button onclick="showUpgrade('Upgrade to Pro')" class="bp w-full" style="margin-top:24px">Upgrade to Pro</button></div>
<div class="card" style="padding:32px"><p style="font-size:13px;font-weight:700;color:var(--txm);text-transform:uppercase">Business</p><p style="font-size:40px;font-weight:800;margin:8px 0 4px">$29.99</p><p style="font-size:13px;color:var(--txm);margin-bottom:24px">per month</p><div class="ci"><i class="fas fa-check"></i><span>Everything in Pro</span></div><div class="ci"><i class="fas fa-check"></i><span>Branded PDFs</span></div><div class="ci"><i class="fas fa-check"></i><span>Unlimited saves</span></div><div class="ci"><i class="fas fa-check"></i><span>1-year history</span></div><div class="ci"><i class="fas fa-check"></i><span>3 team accounts</span></div><div class="ci"><i class="fas fa-check"></i><span>Full REST API</span></div><button onclick="showUpgrade('Go Business')" class="bs w-full" style="margin-top:24px">Choose Business</button></div>
</div></section>

<!-- FAQ -->
<section style="padding:64px 0"><div style="text-align:center;margin-bottom:40px"><h2 style="font-size:32px;font-weight:800">Frequently Asked Questions</h2></div>
<div style="max-width:720px;margin:0 auto" class="space-y-3">
<div class="card" style="padding:20px 24px;cursor:pointer" onclick="this.querySelector('.fa').classList.toggle('hidden');const i=this.querySelector('.fi');i.classList.toggle('fa-plus');i.classList.toggle('fa-minus')"><div style="display:flex;justify-content:space-between;align-items:center"><p style="font-size:15px;font-weight:600">Is ProfitPilot really free?</p><i class="fas fa-plus fi" style="color:var(--txm);font-size:12px"></i></div><p class="fa hidden" style="font-size:13px;color:var(--tx2);margin-top:12px;line-height:1.6">Yes! Basic calculator with all 4 platforms is free forever. 5 PDFs/month and 5 saved products included.</p></div>
<div class="card" style="padding:20px 24px;cursor:pointer" onclick="this.querySelector('.fa').classList.toggle('hidden');const i=this.querySelector('.fi');i.classList.toggle('fa-plus');i.classList.toggle('fa-minus')"><div style="display:flex;justify-content:space-between;align-items:center"><p style="font-size:15px;font-weight:600">How accurate are calculations?</p><i class="fas fa-plus fi" style="color:var(--txm);font-size:12px"></i></div><p class="fa hidden" style="font-size:13px;color:var(--tx2);margin-top:12px;line-height:1.6">We use the latest official fee structures, updated regularly. Calculations match actual platform fees within pennies.</p></div>
<div class="card" style="padding:20px 24px;cursor:pointer" onclick="this.querySelector('.fa').classList.toggle('hidden');const i=this.querySelector('.fi');i.classList.toggle('fa-plus');i.classList.toggle('fa-minus')"><div style="display:flex;justify-content:space-between;align-items:center"><p style="font-size:15px;font-weight:600">What are the plan limits?</p><i class="fas fa-plus fi" style="color:var(--txm);font-size:12px"></i></div><p class="fa hidden" style="font-size:13px;color:var(--tx2);margin-top:12px;line-height:1.6">Free: 5 PDFs, 5 saves, 10 history. Pro: unlimited PDFs, 100 saves, 30-day history, bulk. Business: unlimited everything + team + API.</p></div>
</div></section>

</div>
${footer}

<!-- ================== JAVASCRIPT ================== -->
<script>
// ===== PLANS =====
const PL={free:{n:'Free',pdf:5,sv:5,h:10,hd:0,blk:false,bg:'bf'},pro:{n:'Pro',pdf:-1,sv:100,h:-1,hd:30,blk:true,bg:'bpro'},business:{n:'Business',pdf:-1,sv:-1,h:-1,hd:365,blk:true,bg:'bbiz'}};

function gPS(){try{const s=JSON.parse(localStorage.getItem('pp-ps')||'null');if(s&&s.p){const n=new Date(),r=new Date(s.pr||0);if(n.getMonth()!==r.getMonth()||n.getFullYear()!==r.getFullYear()){s.pu=0;s.pr=n.toISOString();sPS(s)}return s}}catch(e){}const i={p:'free',pu:0,pr:new Date().toISOString()};sPS(i);return i}
function sPS(s){localStorage.setItem('pp-ps',JSON.stringify(s))}
function gP(){return PL[gPS().p]||PL.free}
function gPK(){return gPS().p}

function gSv(){try{return JSON.parse(localStorage.getItem('pp-sv')||'[]')}catch(e){return[]}}
function sSv(a){localStorage.setItem('pp-sv',JSON.stringify(a))}
function gH(){try{return JSON.parse(localStorage.getItem('pp-h')||'[]')}catch(e){return[]}}
function sH(a){localStorage.setItem('pp-h',JSON.stringify(a))}

// ===== THEME =====
function gT(){return localStorage.getItem('pp-t')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}
function aT(t){document.documentElement.className=t;localStorage.setItem('pp-t',t)}
function togTheme(){aT(gT()==='dark'?'light':'dark')}
aT(gT());

// ===== TOAST =====
function toast(m,t='ts'){document.querySelectorAll('.toast').forEach(e=>e.remove());const d=document.createElement('div');d.className='toast '+t;d.innerHTML='<i class="fas fa-'+(t==='ts'?'check-circle':t==='te'?'exclamation-circle':'exclamation-triangle')+'" style="margin-right:8px"></i>'+m;document.body.appendChild(d);setTimeout(()=>d.remove(),3500)}

// ===== PLATFORM =====
let cP='etsy',chI=null,lR=null,lI=null;
const FN={listingFee:'Listing Fee',transactionFee:'Transaction Fee',paymentProcessing:'Payment Processing',offsiteAdsFee:'Offsite Ads',currencyConversion:'Currency Conversion',etsyPlus:'Etsy Plus',referralFee:'Referral Fee',fulfillmentFee:'FBA Fulfillment',storageFee:'Storage Fee',gatewayPenalty:'3rd Party Gateway',monthlyPlanAllocation:'Monthly Plan/sale',finalValueFee:'Final Value Fee',perOrderFee:'Per-Order Fee',promotedListing:'Promoted Listing',internationalFee:'International Fee',storeSubscription:'Store Subscription'};
const FC={listingFee:'#7c3aed',transactionFee:'#2563eb',paymentProcessing:'#d97706',offsiteAdsFee:'#dc2626',currencyConversion:'#0891b2',etsyPlus:'#7c3aed',referralFee:'#7c3aed',fulfillmentFee:'#2563eb',storageFee:'#d97706',gatewayPenalty:'#dc2626',monthlyPlanAllocation:'#7c3aed',finalValueFee:'#2563eb',perOrderFee:'#7c3aed',promotedListing:'#d97706',internationalFee:'#0891b2',storeSubscription:'#059669'};

function swP(p){cP=p;['etsy','amazon','shopify','ebay'].forEach(x=>{document.getElementById('form-'+x).classList.toggle('hidden',x!==p);document.getElementById('tab-'+x).classList.toggle('active',x===p)});document.getElementById('plbl').textContent={etsy:'Etsy Fee Calculator',amazon:'Amazon FBA Fee Calculator',shopify:'Shopify Fee Calculator',ebay:'eBay Fee Calculator'}[p]}

// ===== CALC =====
function pf(id){return parseFloat(document.getElementById(id)?.value)||0}
function pi(id){return parseInt(document.getElementById(id)?.value)||1}
function gv(id){return document.getElementById(id)?.value||''}
function gc(id){return document.getElementById(id)?.checked||false}

async function calc(){
  let b={},ep='';
  if(cP==='etsy'){ep='/api/calculate/etsy';b={sellingPrice:pf('e-p'),shippingPrice:pf('e-sh'),cogs:pf('e-c'),offsiteAds:gv('e-oa'),currencyConversion:gc('e-cc'),etsyPlus:gc('e-ep'),quantity:pi('e-q')}}
  else if(cP==='amazon'){ep='/api/calculate/amazon';b={sellingPrice:pf('a-p'),cogs:pf('a-c'),category:gv('a-cat'),sizeCategory:gv('a-sz'),weight:1,storageCuFt:pf('a-st'),storageSeason:gv('a-ss'),quantity:pi('a-q')}}
  else if(cP==='shopify'){ep='/api/calculate/shopify';b={sellingPrice:pf('s-p'),cogs:pf('s-c'),plan:gv('s-pl'),thirdPartyGateway:gc('s-gw'),monthlySales:pi('s-ms'),quantity:pi('s-q')}}
  else{ep='/api/calculate/ebay';b={sellingPrice:pf('b-p'),shippingPrice:pf('b-sh'),cogs:pf('b-c'),category:gv('b-cat'),storeSubscription:gv('b-sub'),promotedListing:gc('b-pr'),promotedRate:pf('b-prt'),internationalFee:gc('b-il'),quantity:pi('b-q')}}
  try{const r=await fetch(ep,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)});const j=await r.json();if(j.success){lR=j.data;lI={platform:cP,...b};renRes(j.data);addH(j.data)}}catch(e){console.error(e)}
}

function renRes(d){
  document.getElementById('rph').classList.add('hidden');
  const rc=document.getElementById('rc');rc.classList.remove('hidden');rc.style.display='block';
  document.getElementById('btnPdf').classList.remove('hidden');
  document.getElementById('btnSv').classList.remove('hidden');
  const pe=document.getElementById('rProfit');pe.textContent='$'+d.netProfit.toFixed(2);pe.className=d.netProfit>=0?'pu':'pd';pe.style.cssText='font-size:40px;font-weight:800;letter-spacing:-.02em';
  const pc=document.getElementById('pc');pc.style.borderColor=d.netProfit>=0?'#059669':'#dc2626';pc.style.background=d.netProfit>=0?(gT()==='dark'?'rgba(16,185,129,.08)':'#ecfdf5'):(gT()==='dark'?'rgba(220,38,38,.08)':'#fef2f2');
  document.getElementById('rMarg').textContent=d.profitMargin.toFixed(1)+'%';
  document.getElementById('rRoi').textContent=d.roi.toFixed(1)+'%';
  document.getElementById('rRev').textContent='$'+d.revenue.toFixed(2);
  document.getElementById('rFees').textContent='$'+d.totalFees.toFixed(2);
  document.getElementById('rCogs').textContent='$'+d.cogs.toFixed(2);
  renChart(d);renFees(d);
}

function renChart(d){
  const ctx=document.getElementById('chart1').getContext('2d');if(chI)chI.destroy();const dk=gT()==='dark';
  chI=new Chart(ctx,{type:'doughnut',data:{labels:['Net Profit','Platform Fees','Cost of Goods'],datasets:[{data:[Math.max(d.netProfit,0),d.totalFees,d.cogs],backgroundColor:['#059669','#d97706','#dc2626'],borderWidth:0,hoverOffset:6}]},options:{responsive:true,cutout:'68%',plugins:{legend:{position:'bottom',labels:{color:dk?'#94a3b8':'#475569',padding:12,font:{size:11,family:'Plus Jakarta Sans',weight:600},usePointStyle:true,pointStyle:'circle'}},tooltip:{backgroundColor:dk?'#1e293b':'#fff',titleColor:dk?'#f1f5f9':'#0f172a',bodyColor:dk?'#94a3b8':'#475569',borderColor:dk?'#334155':'#e2e8f0',borderWidth:1,cornerRadius:10,padding:12,callbacks:{label:c=>{const v=c.parsed,t=c.dataset.data.reduce((a,b)=>a+b,0);return c.label+': $'+v.toFixed(2)+' ('+(t>0?((v/t)*100).toFixed(1):0)+'%)'}}}}}})}

function renFees(d){
  const el=document.getElementById('feeD');const mx=Math.max(...Object.values(d.fees).map(Number));
  let h='<p style="font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--txm);margin-bottom:12px">Fee Breakdown</p>';
  for(const[k,v] of Object.entries(d.fees)){if(v===0)continue;const pct=mx>0?(v/mx)*100:0;const col=FC[k]||'#2563eb';h+='<div class="cf" style="padding:12px 14px;margin-bottom:6px"><div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px"><span style="font-size:12px;font-weight:500;color:var(--tx2)">'+(FN[k]||k)+'</span><span style="font-size:13px;font-weight:700;color:'+col+'">$'+parseFloat(v).toFixed(2)+'</span></div><div class="fbt"><div class="fbf" style="width:'+pct+'%;background:'+col+'"></div></div></div>'}
  el.innerHTML=h;
}

// ===== PDF EXPORT - COMPLETE jsPDF WITH ALL INPUT DETAILS =====
function getInputRows(){
  if(!lI)return[];
  const p=lI.platform,rows=[];
  if(p==='etsy'){
    rows.push(['Selling Price','$'+(lI.sellingPrice||0).toFixed(2)]);
    rows.push(['Shipping Price','$'+(lI.shippingPrice||0).toFixed(2)]);
    rows.push(['Cost of Goods (per unit)','$'+(lI.cogs||0).toFixed(2)]);
    rows.push(['Quantity',''+(lI.quantity||1)]);
    rows.push(['Offsite Ads',{none:'None',optional:'Optional (15%)',mandatory:'Mandatory (12%)'}[lI.offsiteAds]||'None']);
    rows.push(['Currency Conversion',lI.currencyConversion?'Yes (2.5%)':'No']);
    rows.push(['Etsy Plus',lI.etsyPlus?'Yes ($10/mo)':'No']);
  }else if(p==='amazon'){
    rows.push(['Selling Price','$'+(lI.sellingPrice||0).toFixed(2)]);
    rows.push(['Cost of Goods (per unit)','$'+(lI.cogs||0).toFixed(2)]);
    rows.push(['Category',(lI.category||'other').charAt(0).toUpperCase()+(lI.category||'other').slice(1)]);
    rows.push(['Size Category',(lI.sizeCategory||'').replace(/_/g,' ')]);
    rows.push(['Storage (cu ft)',''+(lI.storageCuFt||0)]);
    rows.push(['Storage Season',(lI.storageSeason||'standard')==='peak'?'Peak (Oct-Dec)':'Standard (Jan-Sep)']);
    rows.push(['Quantity',''+(lI.quantity||1)]);
  }else if(p==='shopify'){
    rows.push(['Selling Price','$'+(lI.sellingPrice||0).toFixed(2)]);
    rows.push(['Cost of Goods (per unit)','$'+(lI.cogs||0).toFixed(2)]);
    rows.push(['Shopify Plan',(lI.plan||'basic').charAt(0).toUpperCase()+(lI.plan||'basic').slice(1)]);
    rows.push(['3rd Party Gateway',lI.thirdPartyGateway?'Yes':'No']);
    rows.push(['Monthly Sales Volume',''+(lI.monthlySales||1)]);
    rows.push(['Quantity',''+(lI.quantity||1)]);
  }else if(p==='ebay'){
    rows.push(['Selling Price','$'+(lI.sellingPrice||0).toFixed(2)]);
    rows.push(['Shipping Price','$'+(lI.shippingPrice||0).toFixed(2)]);
    rows.push(['Cost of Goods (per unit)','$'+(lI.cogs||0).toFixed(2)]);
    rows.push(['Category',(lI.category||'other').charAt(0).toUpperCase()+(lI.category||'other').slice(1)]);
    rows.push(['Store Subscription',(lI.storeSubscription||'none').charAt(0).toUpperCase()+(lI.storeSubscription||'none').slice(1)]);
    rows.push(['Promoted Listing',lI.promotedListing?'Yes ('+((lI.promotedRate||5))+'%)':'No']);
    rows.push(['International Fee',lI.internationalFee?'Yes (1.5%)':'No']);
    rows.push(['Quantity',''+(lI.quantity||1)]);
  }
  return rows;
}

function expPDF(){
  if(!lR){toast('Calculate first!','tw');return}
  const pl=gP(),st=gPS();
  if(pl.pdf!==-1&&st.pu>=pl.pdf){showUpgrade('You used all '+pl.pdf+' PDF exports this month. Upgrade for unlimited!');return}

  try{
  const{jsPDF}=window.jspdf;
  const doc=new jsPDF('p','mm','a4');
  const d=lR;
  const w=doc.internal.pageSize.getWidth();
  const now=new Date().toLocaleString('en-US',{year:'numeric',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit'});

  // Header bar
  doc.setFillColor(37,99,235);doc.rect(0,0,w,32,'F');
  doc.setTextColor(255,255,255);doc.setFontSize(20);doc.setFont('helvetica','bold');
  doc.text('ProfitPilot',15,16);
  doc.setFontSize(10);doc.setFont('helvetica','normal');
  doc.text('Profit Analysis Report',15,24);
  doc.setFontSize(8);doc.text(now,w-15,16,{align:'right'});
  doc.text('www.profitpilot.com',w-15,22,{align:'right'});

  let y=42;

  // Platform & Summary Box
  doc.setFillColor(248,250,252);doc.roundedRect(15,y,w-30,28,3,3,'F');
  doc.setTextColor(15,23,42);doc.setFontSize(14);doc.setFont('helvetica','bold');
  doc.text(d.platform+' Profit Report',20,y+10);
  doc.setFontSize(9);doc.setFont('helvetica','normal');doc.setTextColor(71,85,105);
  doc.text('Revenue: $'+d.revenue.toFixed(2)+' | Total Fees: $'+d.totalFees.toFixed(2)+' | COGS: $'+d.cogs.toFixed(2),20,y+20);
  y+=36;

  // Big Profit Box
  const profitCol=d.netProfit>=0?[5,150,105]:[220,38,38];
  doc.setFillColor(profitCol[0],profitCol[1],profitCol[2]);doc.roundedRect(15,y,w-30,30,3,3,'F');
  doc.setTextColor(255,255,255);doc.setFontSize(12);doc.setFont('helvetica','bold');
  doc.text('NET PROFIT',20,y+11);
  doc.setFontSize(22);doc.text('$'+d.netProfit.toFixed(2),20,y+24);
  doc.setFontSize(10);
  doc.text('Margin: '+d.profitMargin.toFixed(1)+'%',w-70,y+14);
  doc.text('ROI: '+d.roi.toFixed(1)+'%',w-70,y+24);
  y+=38;

  // ===== INPUT PARAMETERS TABLE (NEW - FIXES MISSING DETAILS) =====
  const inputRows=getInputRows();
  if(inputRows.length>0){
    doc.setTextColor(15,23,42);doc.setFontSize(12);doc.setFont('helvetica','bold');
    doc.text('Input Parameters',15,y);y+=6;
    doc.autoTable({startY:y,head:[['Parameter','Value']],body:inputRows,theme:'grid',headStyles:{fillColor:[8,145,178],textColor:255,fontStyle:'bold',fontSize:9},bodyStyles:{fontSize:9},columnStyles:{0:{cellWidth:80,fontStyle:'bold'},1:{cellWidth:80}},margin:{left:15,right:15},alternateRowStyles:{fillColor:[241,245,249]}});
    y=doc.lastAutoTable.finalY+10;
  }

  // Revenue Breakdown Table
  if(y>240){doc.addPage();y=20}
  doc.setTextColor(15,23,42);doc.setFontSize(12);doc.setFont('helvetica','bold');
  doc.text('Revenue Breakdown',15,y);y+=6;

  const revRows=[
    ['Total Revenue','$'+d.revenue.toFixed(2),'100.0%'],
    ['Total Platform Fees','-$'+d.totalFees.toFixed(2),(d.revenue>0?((d.totalFees/d.revenue)*100).toFixed(1):'0')+'%'],
    ['Cost of Goods Sold','-$'+d.cogs.toFixed(2),(d.revenue>0?((d.cogs/d.revenue)*100).toFixed(1):'0')+'%'],
    ['Net Profit','$'+d.netProfit.toFixed(2),d.profitMargin.toFixed(1)+'%']
  ];
  doc.autoTable({startY:y,head:[['Item','Amount','% of Revenue']],body:revRows,theme:'grid',headStyles:{fillColor:[37,99,235],textColor:255,fontStyle:'bold',fontSize:9},bodyStyles:{fontSize:9},columnStyles:{0:{cellWidth:80},1:{cellWidth:45,halign:'right'},2:{cellWidth:35,halign:'right'}},margin:{left:15,right:15},didParseCell:function(data){if(data.section==='body'&&data.row.index===3){data.cell.styles.fontStyle='bold';data.cell.styles.fillColor=d.netProfit>=0?[236,253,245]:[254,242,242]}}});
  y=doc.lastAutoTable.finalY+10;

  // Fee Breakdown Table - ALL FEES ALWAYS SHOWN
  if(y>240){doc.addPage();y=20}
  doc.setTextColor(15,23,42);doc.setFontSize(12);doc.setFont('helvetica','bold');
  doc.text('Detailed Fee Breakdown',15,y);y+=6;

  const feeRows=[];
  for(const[k,v] of Object.entries(d.fees)){
    const amt=parseFloat(v);
    feeRows.push([FN[k]||k,'$'+amt.toFixed(2),amt>0&&d.totalFees>0?((amt/d.totalFees)*100).toFixed(1)+'%':'0.0%']);
  }
  feeRows.push(['TOTAL FEES','$'+d.totalFees.toFixed(2),'100%']);

  doc.autoTable({startY:y,head:[['Fee Type','Amount','% of Fees']],body:feeRows,theme:'grid',headStyles:{fillColor:[217,119,6],textColor:255,fontStyle:'bold',fontSize:9},bodyStyles:{fontSize:9},columnStyles:{0:{cellWidth:80},1:{cellWidth:45,halign:'right'},2:{cellWidth:35,halign:'right'}},margin:{left:15,right:15},didParseCell:function(data){if(data.section==='body'&&data.row.index===feeRows.length-1){data.cell.styles.fontStyle='bold';data.cell.styles.fillColor=[254,243,199]}}});
  y=doc.lastAutoTable.finalY+10;

  // Key Metrics
  if(y>240){doc.addPage();y=20}
  doc.setTextColor(15,23,42);doc.setFontSize(12);doc.setFont('helvetica','bold');
  doc.text('Key Performance Metrics',15,y);y+=6;
  const bep=(d.totalFees+d.cogs);
  doc.autoTable({startY:y,head:[['Metric','Value','Status']],body:[
    ['Net Profit','$'+d.netProfit.toFixed(2),d.netProfit>=0?'Profitable':'Loss'],
    ['Profit Margin',d.profitMargin.toFixed(1)+'%',d.profitMargin>=20?'Healthy':d.profitMargin>=10?'Moderate':'Low'],
    ['Return on Investment',d.roi.toFixed(1)+'%',d.roi>=100?'Excellent':d.roi>=50?'Good':'Below Average'],
    ['Fee-to-Revenue Ratio',(d.revenue>0?((d.totalFees/d.revenue)*100).toFixed(1):'0')+'%',d.revenue>0&&(d.totalFees/d.revenue)<0.15?'Low':'High'],
    ['Break-Even Price','$'+bep.toFixed(2),'Min. selling price'],
    ['Effective Fee Rate',(d.revenue>0?((d.totalFees/d.revenue)*100).toFixed(2):'0')+'%','Per dollar of revenue'],
    ['Profit per Unit','$'+(lI&&lI.quantity>1?(d.netProfit/lI.quantity).toFixed(2):d.netProfit.toFixed(2)),'After all fees & COGS']
  ],theme:'grid',headStyles:{fillColor:[124,58,237],textColor:255,fontStyle:'bold',fontSize:9},bodyStyles:{fontSize:9},margin:{left:15,right:15},didParseCell:function(data){if(data.section==='body'){const s=data.row.raw[2];if(s==='Profitable'||s==='Healthy'||s==='Excellent'||s==='Low'){data.cell.styles.textColor=[5,150,105]}else if(s==='Loss'||s==='High'){data.cell.styles.textColor=[220,38,38]}}}});
  y=doc.lastAutoTable.finalY+12;

  // Footer
  if(y>270){doc.addPage();y=20}
  doc.setDrawColor(226,232,240);doc.line(15,y,w-15,y);y+=6;
  doc.setFontSize(8);doc.setTextColor(148,163,184);doc.setFont('helvetica','normal');
  doc.text('Generated by ProfitPilot | www.profitpilot.com | '+now,15,y);
  doc.text('This report is for informational purposes only. Actual fees may vary. Always verify with the respective platform.',15,y+5);
  doc.text('Plan: '+gP().n+' | Report ID: PP-'+Date.now().toString(36).toUpperCase(),15,y+10);

  const fn='ProfitPilot-'+d.platform.replace(/\\s+/g,'-')+'-Report.pdf';
  doc.save(fn);

  if(pl.pdf!==-1){st.pu=(st.pu||0)+1;sPS(st);updUI()}
  toast('PDF exported with all details! '+(pl.pdf===-1?'':'('+(pl.pdf-st.pu)+' left)'));
  }catch(err){console.error('PDF Error:',err);toast('PDF export failed: '+err.message,'te')}
}

// ===== SAVE / HISTORY / UPGRADE =====
function saveProd(){
  if(!lR){toast('Calculate first','tw');return}
  const pl=gP(),sv=gSv();
  if(pl.sv!==-1&&sv.length>=pl.sv){showUpgrade('Reached '+pl.n+' limit of '+pl.sv+' saves. Upgrade!');return}
  sv.unshift({id:Date.now(),platform:lR.platform,revenue:lR.revenue,netProfit:lR.netProfit,profitMargin:lR.profitMargin,totalFees:lR.totalFees,cogs:lR.cogs,roi:lR.roi,fees:{...lR.fees},at:new Date().toISOString()});
  sSv(sv);updUI();toast('Product saved!');
}
function delSv(id){sSv(gSv().filter(s=>s.id!==id));updUI();toast('Removed')}
function clrSaved(){if(!gSv().length)return;if(!confirm('Clear all?'))return;sSv([]);updUI();toast('Cleared')}

function addH(d){
  const pl=gP();let h=gH();
  h.unshift({id:Date.now(),platform:d.platform,revenue:d.revenue,netProfit:d.netProfit,profitMargin:d.profitMargin,totalFees:d.totalFees,cogs:d.cogs,roi:d.roi,fees:{...d.fees},at:new Date().toISOString()});
  if(pl.h!==-1)h=h.slice(0,pl.h);
  if(pl.hd>0){const cut=new Date();cut.setDate(cut.getDate()-pl.hd);h=h.filter(x=>new Date(x.at)>=cut)}
  sH(h);updUI();
}
function clrHist(){if(!gH().length)return;if(!confirm('Clear history?'))return;sH([]);updUI();toast('History cleared')}

function renSvList(){
  const sv=gSv(),el=document.getElementById('svList');
  if(!sv.length){el.innerHTML='<div style="text-align:center;padding:24px 0;font-size:13px;color:var(--txm)"><i class="fas fa-inbox mr-1"></i>No saved products yet</div>';return}
  const PI={Etsy:'fab fa-etsy','Amazon FBA':'fab fa-amazon',Shopify:'fab fa-shopify',eBay:'fab fa-ebay'};
  let h='';sv.forEach(s=>{const c=s.netProfit>=0?'#059669':'#dc2626';const dt=new Date(s.at).toLocaleDateString('en-US',{month:'short',day:'numeric'});h+='<div class="si"><div style="display:flex;align-items:center;gap:10px"><div style="width:32px;height:32px;background:var(--acl);border-radius:8px;display:flex;align-items:center;justify-content:center"><i class="'+(PI[s.platform]||'fas fa-store')+'" style="color:var(--ac);font-size:13px"></i></div><div><p style="font-size:13px;font-weight:600">'+s.platform+' - $'+s.revenue.toFixed(2)+'</p><p style="font-size:11px;color:var(--txm)">'+dt+' | Margin: '+s.profitMargin.toFixed(1)+'%</p></div></div><div style="display:flex;align-items:center;gap:8px"><span style="font-size:14px;font-weight:700;color:'+c+'">$'+s.netProfit.toFixed(2)+'</span><button onclick="event.stopPropagation();delSv('+s.id+')" style="background:none;border:none;color:var(--txm);cursor:pointer;font-size:12px" title="Remove"><i class="fas fa-times"></i></button></div></div>'});
  el.innerHTML=h;
}

function renHList(){
  const h=gH(),el=document.getElementById('hList');
  if(!h.length){el.innerHTML='<div style="text-align:center;padding:24px 0;font-size:13px;color:var(--txm)"><i class="fas fa-clock mr-1"></i>No calculations yet</div>';return}
  const PI={Etsy:'fab fa-etsy','Amazon FBA':'fab fa-amazon',Shopify:'fab fa-shopify',eBay:'fab fa-ebay'};
  let s='';h.forEach(i=>{const c=i.netProfit>=0?'#059669':'#dc2626';const dt=new Date(i.at).toLocaleString('en-US',{month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'});s+='<div class="hi"><div style="display:flex;justify-content:space-between;align-items:center"><div style="display:flex;align-items:center;gap:8px"><i class="'+(PI[i.platform]||'fas fa-store')+'" style="color:var(--ac);font-size:13px"></i><span style="font-size:13px;font-weight:600">'+i.platform+'</span><span style="font-size:11px;color:var(--txm)">$'+i.revenue.toFixed(2)+'</span></div><span style="font-size:14px;font-weight:700;color:'+c+'">$'+i.netProfit.toFixed(2)+'</span></div><div style="display:flex;justify-content:space-between;margin-top:4px"><span style="font-size:11px;color:var(--txm)">'+dt+'</span><span style="font-size:11px;color:var(--txm)">Margin: '+i.profitMargin.toFixed(1)+'%</span></div></div>'});
  el.innerHTML=s;
}

// ===== UPGRADE MODAL =====
let selUp='pro';
function showUpgrade(r){document.getElementById('uReason').textContent=r||'';document.getElementById('uCur').textContent=gP().n;document.getElementById('uModal').style.display='flex';document.getElementById('dwnSec').style.display=gPK()!=='free'?'block':'none';const k=gPK();document.getElementById('mPro').style.opacity=k==='pro'?'.5':'1';document.getElementById('mPro').style.pointerEvents=k==='pro'?'none':'auto';document.getElementById('mBiz').style.opacity=k==='business'?'.5':'1';document.getElementById('mBiz').style.pointerEvents=k==='business'?'none':'auto';if(k==='free')selPlan('pro');else if(k==='pro')selPlan('business')}
function hideUpgrade(){document.getElementById('uModal').style.display='none'}
function selPlan(p){selUp=p;document.getElementById('mPro').style.borderColor=p==='pro'?'#2563eb':'var(--bd)';document.getElementById('mPro').style.background=p==='pro'?'var(--acl)':'transparent';document.getElementById('mBiz').style.borderColor=p==='business'?'#059669':'var(--bd)';document.getElementById('mBiz').style.background=p==='business'?(gT()==='dark'?'rgba(5,150,105,.1)':'#ecfdf5'):'transparent';document.getElementById('btnAct').style.background=p==='business'?'linear-gradient(135deg,#059669,#047857)':'linear-gradient(135deg,#2563eb,#1d4ed8)'}
function actPlan(){const s=gPS();s.p=selUp;sPS(s);hideUpgrade();updUI();toast(PL[selUp].n+' Plan activated!')}
function dwnPlan(){if(!confirm('Downgrade to Free?'))return;const s=gPS();s.p='free';s.pu=0;sPS(s);hideUpgrade();updUI();toast('Downgraded to Free','tw')}

// ===== BULK =====
function togBulk(){if(!gP().blk){showUpgrade('Bulk Calculator is a Pro feature!');return}document.getElementById('bulkP').classList.toggle('hidden')}
async function calcBulk(){
  if(!gP().blk){showUpgrade('Requires Pro+');return}
  const csv=document.getElementById('bcsv').value.trim();if(!csv){toast('Enter CSV','tw');return}
  const lines=csv.split('\\n').filter(l=>l.trim());if(lines.length>100){toast('Max 100 items','te');return}
  const items=lines.map(l=>{const p=l.split(',').map(s=>s.trim());const pl=p[0]?.toLowerCase(),pr=parseFloat(p[1])||0,cg=parseFloat(p[2])||0,qt=parseInt(p[3])||1;
    if(pl==='etsy')return{platform:pl,sellingPrice:pr,shippingPrice:5,cogs:cg,offsiteAds:'none',currencyConversion:false,etsyPlus:false,quantity:qt};
    if(pl==='amazon')return{platform:pl,sellingPrice:pr,cogs:cg,category:'home',sizeCategory:'large_standard_1',weight:1,storageCuFt:.5,storageSeason:'standard',quantity:qt};
    if(pl==='shopify')return{platform:pl,sellingPrice:pr,cogs:cg,plan:'basic',thirdPartyGateway:false,monthlySales:50,quantity:qt};
    if(pl==='ebay')return{platform:pl,sellingPrice:pr,shippingPrice:5,cogs:cg,category:'home',storeSubscription:'none',promotedListing:false,promotedRate:0,internationalFee:false,quantity:qt};
    return{platform:pl,sellingPrice:pr,cogs:cg,quantity:qt}});
  try{const r=await fetch('/api/calculate/bulk',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items})});const j=await r.json();if(j.success){const el=document.getElementById('bulkR'),s=j.data.summary;let h='<div class="cf" style="padding:20px;margin-bottom:12px"><p style="font-size:11px;font-weight:700;text-transform:uppercase;color:var(--txm);margin-bottom:12px">Summary - '+s.totalItems+' Items</p><div class="grid grid-cols-2 md:grid-cols-4 gap-4"><div style="text-align:center"><p style="font-size:10px;color:var(--txm)">Revenue</p><p style="font-size:16px;font-weight:700;color:#2563eb">$'+s.totalRevenue.toFixed(2)+'</p></div><div style="text-align:center"><p style="font-size:10px;color:var(--txm)">Fees</p><p style="font-size:16px;font-weight:700;color:#d97706">$'+s.totalFees.toFixed(2)+'</p></div><div style="text-align:center"><p style="font-size:10px;color:var(--txm)">COGS</p><p style="font-size:16px;font-weight:700;color:#dc2626">$'+s.totalCogs.toFixed(2)+'</p></div><div style="text-align:center"><p style="font-size:10px;color:var(--txm)">Profit</p><p style="font-size:16px;font-weight:700;color:'+(s.totalProfit>=0?'#059669':'#dc2626')+'">$'+s.totalProfit.toFixed(2)+'</p></div></div></div>';
  j.data.results.forEach((r,i)=>{if(r.success){const d=r.data;h+='<div class="cf" style="padding:10px 14px;margin-bottom:4px;display:flex;justify-content:space-between;align-items:center"><span style="font-size:12px;font-weight:600">#'+(i+1)+' '+d.platform+'</span><span style="font-size:13px;font-weight:700;color:'+(d.netProfit>=0?'#059669':'#dc2626')+'">$'+d.netProfit.toFixed(2)+'</span></div>'}});
  el.innerHTML=h}else toast(j.error||'Failed','te')}catch(e){toast('Error','te')}
}

// ===== UI UPDATE =====
function updUI(){
  const pl=gP(),st=gPS(),k=gPK(),sv=gSv(),h=gH();
  const nb=document.getElementById('nb');if(nb)nb.className='badge '+pl.bg;
  document.getElementById('nbt').textContent=pl.n;
  const pbb=document.getElementById('pbb');if(pbb)pbb.className='badge '+pl.bg;
  document.getElementById('pbn').textContent=pl.n+' Plan';
  document.getElementById('pbPdf').innerHTML='<i class="fas fa-file-pdf mr-1"></i>PDF: '+(pl.pdf===-1?'Unlimited':(pl.pdf-st.pu)+'/'+pl.pdf+' left');
  document.getElementById('pbSv').innerHTML='<i class="fas fa-bookmark mr-1"></i>Saved: '+sv.length+(pl.sv===-1?' (Unlimited)':'/'+pl.sv);
  document.getElementById('pbH').innerHTML='<i class="fas fa-history mr-1"></i>History: '+(pl.hd===365?'1 year':pl.hd===30?'30 days':'last '+pl.h);
  document.getElementById('svCnt').textContent=sv.length+(pl.sv===-1?' (Unlimited)':' / '+pl.sv+' ('+pl.n+')');
  const sp=document.getElementById('svProg');if(sp&&pl.sv>0){sp.style.width=Math.min((sv.length/pl.sv)*100,100)+'%';sp.style.background=sv.length>=pl.sv?'#dc2626':'#7c3aed'}
  document.getElementById('hCnt').textContent=h.length+(pl.hd===365?' (1-year)':pl.hd===30?' (30-day)':' / '+pl.h+' ('+pl.n+')');
  document.getElementById('btnUpg').style.display=k==='business'?'none':'flex';
  renSvList();renHList();
}

// ===== AUTO CALC =====
document.addEventListener('input',e=>{if(e.target.closest('[id^=form-]')){clearTimeout(window._ct);window._ct=setTimeout(calc,350)}});
document.addEventListener('change',e=>{if(e.target.closest('[id^=form-]'))calc()});
setTimeout(()=>{calc();updUI()},400);
</script>
`)))

// ===== SUB PAGES =====
const subP = (title: string, active: string, body: string) => shell(title, `
${navbar(active)}
<div style="max-width:800px;margin:0 auto;padding:48px 24px">${body}</div>
<footer style="background:var(--bg2);border-top:1px solid var(--bd);margin-top:64px;padding:32px 24px;text-align:center"><p style="font-size:12px;color:var(--txm)">&copy; 2026 ProfitPilot. All rights reserved. <a href="/" style="color:var(--ac);text-decoration:none">Back to Calculator</a></p></footer>
<script>function gT(){return localStorage.getItem('pp-t')||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}function aT(t){document.documentElement.className=t;localStorage.setItem('pp-t',t)}function togTheme(){aT(gT()==='dark'?'light':'dark')}aT(gT())</script>`)

app.get('/features', (c) => c.html(subP('Features','feat',`<h1 style="font-size:36px;font-weight:800;margin-bottom:12px">Features</h1><p style="color:var(--tx2);font-size:16px;margin-bottom:40px;line-height:1.7">Powerful tools for serious e-commerce sellers.</p><div class="space-y-6"><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px"><i class="fas fa-calculator" style="color:#2563eb;margin-right:8px"></i>Multi-Platform Calculator</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Etsy, Amazon FBA, Shopify, and eBay with all fee types.</p></div><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px"><i class="fas fa-layer-group" style="color:#059669;margin-right:8px"></i>Bulk Calculator <span class="pbs">PRO</span></h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Calculate up to 100 products at once with CSV input.</p></div><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px"><i class="fas fa-file-pdf" style="color:#7c3aed;margin-right:8px"></i>Professional PDF Reports</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Complete detailed PDF with revenue breakdown, all fees, metrics, and performance analysis. Every single data point included.</p></div><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px"><i class="fas fa-bookmark" style="color:#7c3aed;margin-right:8px"></i>Save Products</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Save calculations for quick reference. Free: 5, Pro: 100, Business: Unlimited.</p></div><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px"><i class="fas fa-history" style="color:#0284c7;margin-right:8px"></i>Calculation History</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Auto-saved history with plan-based retention periods.</p></div><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px"><i class="fas fa-moon" style="color:#0284c7;margin-right:8px"></i>Dark & Light Mode</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Auto-detects system preference. Toggle anytime.</p></div></div><div style="text-align:center;margin-top:48px"><a href="/" class="bp" style="display:inline-flex;align-items:center;gap:8px;text-decoration:none"><i class="fas fa-calculator"></i> Try Calculator</a></div>`)))

app.get('/pricing', (c) => c.html(subP('Pricing','price',`<h1 style="font-size:36px;font-weight:800;margin-bottom:12px">Pricing Plans</h1><p style="color:var(--tx2);font-size:16px;margin-bottom:40px;line-height:1.7">Start free. Upgrade when ready.</p><div class="space-y-6"><div class="card" style="padding:28px"><div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><h3 style="font-size:20px;font-weight:700">Free</h3><span style="font-size:28px;font-weight:800">$0</span></div><p style="color:var(--tx2);font-size:14px;margin:12px 0 16px">Forever free.</p><div class="ci"><i class="fas fa-check"></i><span>All 4 platforms</span></div><div class="ci"><i class="fas fa-check"></i><span>5 PDF exports/month</span></div><div class="ci"><i class="fas fa-check"></i><span>5 saved products</span></div><div class="ci"><i class="fas fa-check"></i><span>10 history items</span></div></div><div class="card" style="padding:28px;border-color:#2563eb"><div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><h3 style="font-size:20px;font-weight:700;color:#2563eb">Pro</h3><span style="font-size:28px;font-weight:800">$9.99<span style="font-size:14px;font-weight:500;color:var(--txm)">/mo</span></span></div><p style="color:var(--tx2);font-size:14px;margin:12px 0 16px">For growing sellers.</p><div class="ci"><i class="fas fa-check"></i><span>Everything in Free</span></div><div class="ci"><i class="fas fa-check"></i><span>Bulk calc (100 items)</span></div><div class="ci"><i class="fas fa-check"></i><span>Unlimited PDFs</span></div><div class="ci"><i class="fas fa-check"></i><span>100 saved products</span></div><div class="ci"><i class="fas fa-check"></i><span>30-day history</span></div></div><div class="card" style="padding:28px"><div style="display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:8px"><h3 style="font-size:20px;font-weight:700">Business</h3><span style="font-size:28px;font-weight:800">$29.99<span style="font-size:14px;font-weight:500;color:var(--txm)">/mo</span></span></div><p style="color:var(--tx2);font-size:14px;margin:12px 0 16px">For teams.</p><div class="ci"><i class="fas fa-check"></i><span>Everything in Pro</span></div><div class="ci"><i class="fas fa-check"></i><span>Branded PDFs</span></div><div class="ci"><i class="fas fa-check"></i><span>Unlimited saves</span></div><div class="ci"><i class="fas fa-check"></i><span>1-year history</span></div><div class="ci"><i class="fas fa-check"></i><span>Team accounts + API</span></div></div></div>`)))

app.get('/about', (c) => c.html(subP('About','about',`<h1 style="font-size:36px;font-weight:800;margin-bottom:12px">About ProfitPilot</h1><p style="color:var(--tx2);font-size:16px;margin-bottom:32px;line-height:1.7">Helping every seller know their real profit.</p><div class="card" style="padding:28px;margin-bottom:24px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px">Our Mission</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Accurate, instant profit calculations so sellers make informed decisions.</p></div><div class="card" style="padding:28px"><h3 style="font-size:18px;font-weight:700;margin-bottom:8px">The Problem</h3><p style="color:var(--tx2);font-size:14px;line-height:1.7">Complex layered fees cause sellers to lose money. ProfitPilot exposes every hidden fee.</p></div>`)))

app.get('/contact', (c) => c.html(subP('Contact','contact',`<h1 style="font-size:36px;font-weight:800;margin-bottom:12px">Get in Touch</h1><p style="color:var(--tx2);font-size:16px;margin-bottom:40px">Questions? We'd love to hear from you.</p><div class="grid grid-cols-1 md:grid-cols-3 gap-6" style="margin-bottom:40px"><div class="card" style="padding:24px;text-align:center"><i class="fas fa-envelope" style="color:#2563eb;font-size:24px;margin-bottom:12px"></i><h4 style="font-size:15px;font-weight:700;margin-bottom:4px">Email</h4><p style="font-size:13px;color:var(--tx2)">support@profitpilot.com</p></div><div class="card" style="padding:24px;text-align:center"><i class="fas fa-comments" style="color:#059669;font-size:24px;margin-bottom:12px"></i><h4 style="font-size:15px;font-weight:700;margin-bottom:4px">Live Chat</h4><p style="font-size:13px;color:var(--tx2)">Mon-Fri 9am-6pm</p></div><div class="card" style="padding:24px;text-align:center"><i class="fas fa-headset" style="color:#d97706;font-size:24px;margin-bottom:12px"></i><h4 style="font-size:15px;font-weight:700;margin-bottom:4px">Priority</h4><p style="font-size:13px;color:var(--tx2)">24/7 for Business users</p></div></div><div class="card" style="padding:32px"><h3 style="font-size:18px;font-weight:700;margin-bottom:20px">Send Message</h3><div class="space-y-4"><div class="grid grid-cols-1 md:grid-cols-2 gap-4"><div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Name</label><input type="text" class="im" placeholder="John Doe"></div><div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Email</label><input type="email" class="im" placeholder="john@example.com"></div></div><div><label style="font-size:12px;font-weight:600;color:var(--tx2);display:block;margin-bottom:6px">Message</label><textarea class="im" rows="5" placeholder="Tell us..." style="resize:vertical"></textarea></div><button class="bp" style="width:100%">Send Message</button></div></div>`)))

app.get('/privacy', (c) => c.html(subP('Privacy Policy','',`<h1 style="font-size:36px;font-weight:800;margin-bottom:12px">Privacy Policy</h1><p style="color:var(--tx2);font-size:14px;margin-bottom:32px">Last updated: March 29, 2026</p><div class="space-y-6"><div class="card" style="padding:24px"><h3 style="font-size:16px;font-weight:700;color:var(--tx);margin-bottom:8px">1. Data Collection</h3><p style="font-size:14px;color:var(--tx2);line-height:1.8">Minimal data collected. Calculations processed in real-time, stored locally in your browser.</p></div><div class="card" style="padding:24px"><h3 style="font-size:16px;font-weight:700;color:var(--tx);margin-bottom:8px">2. Security</h3><p style="font-size:14px;color:var(--tx2);line-height:1.8">TLS 1.3 encryption. Payments via Stripe, never stored on our servers.</p></div><div class="card" style="padding:24px"><h3 style="font-size:16px;font-weight:700;color:var(--tx);margin-bottom:8px">3. Contact</h3><p style="font-size:14px;color:var(--tx2);line-height:1.8">privacy@profitpilot.com</p></div></div>`)))

app.get('/terms', (c) => c.html(subP('Terms of Service','',`<h1 style="font-size:36px;font-weight:800;margin-bottom:12px">Terms of Service</h1><p style="color:var(--tx2);font-size:14px;margin-bottom:32px">Last updated: March 29, 2026</p><div class="space-y-6"><div class="card" style="padding:24px"><h3 style="font-size:16px;font-weight:700;color:var(--tx);margin-bottom:8px">1. Terms</h3><p style="font-size:14px;color:var(--tx2);line-height:1.8">By using ProfitPilot, you agree to these terms.</p></div><div class="card" style="padding:24px"><h3 style="font-size:16px;font-weight:700;color:var(--tx);margin-bottom:8px">2. Service</h3><p style="font-size:14px;color:var(--tx2);line-height:1.8">ProfitPilot provides informational profit calculations. Verify with respective platforms.</p></div><div class="card" style="padding:24px"><h3 style="font-size:16px;font-weight:700;color:var(--tx);margin-bottom:8px">3. Payments</h3><p style="font-size:14px;color:var(--tx2);line-height:1.8">Billed monthly. Cancel anytime. 14-day refund guarantee.</p></div></div>`)))

export default app
