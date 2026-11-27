import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import QRCode from 'qrcode';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const output = path.join(root, 'deliverables');
const cards = path.join(output, 'share-cards');
fs.mkdirSync(cards, { recursive: true });

function readJson(relativePath, fallback) {
  const filePath = path.join(root, relativePath);
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function escapeXml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  }[character]));
}

function imageData(fileName) {
  const filePath = path.join(root, 'assets', 'images', fileName);
  if (!fs.existsSync(filePath)) return '';
  const extension = path.extname(filePath).toLowerCase();
  const mime = extension === '.jpg' || extension === '.jpeg' ? 'image/jpeg' : extension === '.svg' ? 'image/svg+xml' : 'image/png';
  return 'data:' + mime + ';base64,' + fs.readFileSync(filePath).toString('base64');
}

function coverFor(planId) {
  const names = {
    dali: 'dali-erhai.jpg',
    tengchong: 'tengchong-rehai.jpg',
    xishuangbanna: 'xishuangbanna-tropical.jpg'
  };
  return imageData(names[planId] || 'hero.jpg') || imageData('hero.jpg');
}

function budget(plan) {
  const rows = plan?.budgets?.balanced || [];
  return rows.reduce((summary, row) => {
    const amount = Number(row.amount ?? ((Number(row.low) || 0) + (Number(row.high) || 0)) / 2);
    return summary + (Number.isFinite(amount) ? amount : 0);
  }, 0);
}

function svgDocument(content, width, height) {
  return '<svg xmlns="http://www.w3.org/2000/svg" width="' + width + '" height="' + height + '" viewBox="0 0 ' + width + ' ' + height + '">' + content + '</svg>';
}

function browserExecutable() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser'
  ].filter(Boolean);
  return candidates.find((candidate) => fs.existsSync(candidate));
}

async function launchBrowser() {
  const options = { headless: true };
  const executablePath = browserExecutable();
  if (executablePath) options.executablePath = executablePath;
  try {
    return await chromium.launch(options);
  } catch (error) {
    if (!executablePath) throw new Error('Chromium is unavailable for image/PDF artifacts. ' + error.message);
    delete options.executablePath;
    return chromium.launch(options);
  }
}

function printDocument(plans) {
  const sections = plans.slice(0, 3).map((plan, index) => {
    const days = (plan.days || []).map((day, dayIndex) => {
      return '<li><strong>Day ' + (dayIndex + 1) + ' · ' + escapeXml(day.title || day.theme || '') + '</strong><br>' +
        escapeXml(day.summary || day.detail || day.city || '') + '</li>';
    }).join('');
    const highlights = (plan.highlights || []).slice(0, 4).map((item) => '<li>' + escapeXml(item) + '</li>').join('');
    return '<section><p class="kicker">方案 ' + (index + 1) + ' · 昆明＋' + escapeXml(plan.city || plan.id) + '</p>' +
      '<h1>' + escapeXml(plan.name || '云南双城方案') + '</h1>' +
      '<p class="lead">' + escapeXml(plan.theme || plan.summary || '') + '</p>' +
      '<p>' + escapeXml(plan.summary || '') + '</p>' +
      '<h2>核心体验</h2><ul>' + highlights + '</ul>' +
      '<h2>每日安排</h2><ol>' + days + '</ol></section>';
  }).join('');
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><style>' +
    '@page{size:A4;margin:16mm}body{font-family:Arial,"Microsoft YaHei",sans-serif;color:#252b28;line-height:1.6}section{break-after:page}section:last-child{break-after:auto}.kicker{color:#777b77;letter-spacing:.12em;text-transform:uppercase;font-size:11px}.lead{font-size:18px;color:#34483f}h1{font-size:28px;margin:.2em 0}h2{font-size:16px;border-bottom:1px solid #c7ab8a;padding-bottom:4px;margin-top:20px}ul,ol{padding-left:22px}li{margin:5px 0}</style></head><body>' +
    '<p class="kicker">YUNNAN ESCAPE 2027 · 山野、烟火与慢时光</p>' + sections +
    '</body></html>';
}

async function generateRasterAndPdf(plans) {
  const browser = await launchBrowser();
  try {
    const page = await browser.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 });
    const svgFiles = [
      ...plans.slice(0, 3).map((plan, index) => ({
        source: path.join(cards, 'plan-' + (index + 1) + '-' + (plan.id || index + 1) + '.svg'),
        target: path.join(cards, 'plan-' + (index + 1) + '-' + (plan.id || index + 1) + '.png')
      })),
      { source: path.join(output, 'cover.svg'), target: path.join(output, 'cover.png') }
    ];
    for (const item of svgFiles) {
      const svg = fs.readFileSync(item.source, 'utf8');
      const encoded = Buffer.from(svg).toString('base64');
      await page.setContent('<style>html,body{margin:0;padding:0;background:#f7f5f0}img{display:block;width:1080px;height:1350px}</style><img src="data:image/svg+xml;base64,' + encoded + '" alt="">');
      await page.locator('img').screenshot({ path: item.target });
    }
    const printPage = await browser.newPage({ viewport: { width: 1240, height: 1754 } });
    await printPage.setContent(printDocument(plans));
    await printPage.pdf({ path: path.join(output, 'Yunnan_Escape_2027_Print.pdf'), format: 'A4', printBackground: true, margin: { top: '0', right: '0', bottom: '0', left: '0' } });
    await printPage.close();
  } finally {
    await browser.close();
  }
}

function shareCard(plan, index) {
  const image = coverFor(plan.id);
  const title = escapeXml(plan.name || '云南双城方案');
  const city = escapeXml(plan.city || plan.id || '云南');
  const theme = escapeXml(plan.theme || plan.summary || '山野、烟火与慢时光');
  const amount = Math.round(budget(plan)).toLocaleString('zh-CN');
  const imageNode = image ? '<image href="' + image + '" x="0" y="0" width="1080" height="760" preserveAspectRatio="xMidYMid slice"/>' : '<rect width="1080" height="760" fill="#789ba8"/>';
  const content = [
    '<rect width="1080" height="1350" fill="#f7f5f0"/>',
    imageNode,
    '<rect x="0" y="570" width="1080" height="190" fill="#252b28" fill-opacity=".48"/>',
    '<rect x="0" y="760" width="1080" height="590" fill="#f7f5f0"/>',
    '<text x="72" y="95" fill="#f7f5f0" font-family="Arial, sans-serif" font-size="24" letter-spacing="5">YUNNAN ESCAPE 2027</text>',
    '<text x="72" y="675" fill="#ffffff" font-family="Arial, sans-serif" font-size="52" font-weight="700">' + title + '</text>',
    '<text x="72" y="840" fill="#34483f" font-family="Arial, sans-serif" font-size="34" font-weight="700">昆明 ＋ ' + city + '</text>',
    '<text x="72" y="915" fill="#777b77" font-family="Arial, sans-serif" font-size="28">' + theme + '</text>',
    '<line x1="72" y1="1000" x2="1008" y2="1000" stroke="#c7ab8a" stroke-width="2"/>',
    '<text x="72" y="1080" fill="#777b77" font-family="Arial, sans-serif" font-size="24">2027.01.16 — 2027.01.23 · 两人 · 8天7晚</text>',
    '<text x="72" y="1190" fill="#252b28" font-family="Arial, sans-serif" font-size="32">均衡度假参考预算</text>',
    '<text x="72" y="1260" fill="#34483f" font-family="Arial, sans-serif" font-size="48" font-weight="700">¥' + amount + '</text>',
    '<text x="1008" y="1260" text-anchor="end" fill="#777b77" font-family="Arial, sans-serif" font-size="22">方案 ' + (index + 1) + ' / 3</text>'
  ].join('');
  return svgDocument(content, 1080, 1350);
}

const source = readJson('data/itineraries.json', { plans: [] });
const plans = Array.isArray(source) ? source : source.plans || [];
if (!plans.length) throw new Error('data/itineraries.json contains no plans');
plans.slice(0, 3).forEach((plan, index) => {
  fs.writeFileSync(path.join(cards, 'plan-' + (index + 1) + '-' + (plan.id || index + 1) + '.svg'), shareCard(plan, index));
});

const first = plans[0];
const cover = shareCard({ ...first, name: '山野、烟火与慢时光', theme: '我们的云南双城度假计划' }, 0);
fs.writeFileSync(path.join(output, 'cover.svg'), cover);

const siteUrl = process.env.YUNNAN_PUBLIC_URL || process.env.PUBLIC_SITE_URL || '';
const verified = process.env.YUNNAN_PUBLIC_VERIFIED === 'true' || process.env.PUBLIC_SITE_VERIFIED === 'true';
if (siteUrl && verified) {
  const qr = await QRCode.toString(siteUrl, { type: 'svg', errorCorrectionLevel: 'M', margin: 2, width: 640 });
  fs.writeFileSync(path.join(output, 'website-qr.svg'), qr);
  console.log('artifacts: cards, cover and verified URL QR generated');
} else {
  const qrPath = path.join(output, 'website-qr.svg');
  if (fs.existsSync(qrPath)) fs.rmSync(qrPath);
  console.log('artifacts: cards and cover generated; QR withheld until YUNNAN_PUBLIC_URL is verified');
}

await generateRasterAndPdf(plans);
console.log('artifacts: PNG cards, cover PNG and printable PDF generated');
