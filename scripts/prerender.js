import http from 'http';
import { readFile, writeFile, mkdir } from 'fs/promises';
import { existsSync } from 'fs';
import { dirname, join, extname } from 'path';
import { fileURLToPath } from 'url';

const IS_SERVERLESS = !!process.env.VERCEL || !!process.env.AWS_LAMBDA_FUNCTION_NAME;

let puppeteer;
let launchOptions;
if (IS_SERVERLESS) {
  puppeteer = (await import('puppeteer-core')).default;
  const chromium = (await import('@sparticuz/chromium')).default;
  launchOptions = {
    args: chromium.args,
    executablePath: await chromium.executablePath(),
    headless: chromium.headless,
  };
} else {
  puppeteer = (await import('puppeteer')).default;
  launchOptions = {
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  };
}

const __dirname = dirname(fileURLToPath(import.meta.url));
const DIST = join(__dirname, '..', 'dist');
const PORT = 45678;

const ROUTES = [
  '/',
  '/about',
  '/programs',
  '/chapters',
  '/events',
  '/impact',
  '/partnerships',
  '/donate',
  '/membership',
  '/contact',
  '/volunteer',
  '/newsletter',
  '/aisummit',
  '/aisummit/openai',
  '/aisummit/survey',
];

// Routes that render client-side only (no prerendered markup, so no hydration),
// but still need their own link-preview tags for iMessage, Slack, LinkedIn, etc.
const SHELL_ROUTES = [
  {
    path: '/survey/2026',
    title: 'BERG 2026 Year-End Survey',
    description: 'Help shape BERG Collective’s 2027 programming. About 8 minutes, and every question is optional.',
  },
];

function escAttr(v) {
  return String(v).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
}

function shellWithMeta(shell, { path, title, description }) {
  const url = `https://bergcollective.org${path}`;
  const t = escAttr(title);
  const d = escAttr(description);
  const swaps = [
    [/<title>[^<]*<\/title>/, `<title>${t}</title>`],
    [/(<meta name="description" content=")[^"]*/, `$1${d}`],
    [/(<link rel="canonical" href=")[^"]*/, `$1${url}`],
    [/(<meta property="og:title" content=")[^"]*/, `$1${t}`],
    [/(<meta property="og:description" content=")[^"]*/, `$1${d}`],
    [/(<meta property="og:url" content=")[^"]*/, `$1${url}`],
    [/(<meta name="twitter:title" content=")[^"]*/, `$1${t}`],
    [/(<meta name="twitter:description" content=")[^"]*/, `$1${d}`],
  ];
  let html = shell;
  for (const [re, rep] of swaps) {
    if (!re.test(html)) throw new Error(`prerender: ${path} could not set ${re}`);
    html = html.replace(re, rep);
  }
  return html;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.ico': 'image/x-icon',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
};

function startServer() {
  return new Promise((resolve) => {
    const server = http.createServer(async (req, res) => {
      try {
        const url = new URL(req.url, `http://localhost:${PORT}`);
        let filePath = join(DIST, decodeURIComponent(url.pathname));
        if (url.pathname.endsWith('/')) filePath = join(filePath, 'index.html');
        if (!existsSync(filePath) || (await readFile(filePath).then(() => false).catch(() => true))) {
          // SPA fallback
          filePath = join(DIST, 'index.html');
        }
        const ext = extname(filePath).toLowerCase();
        const body = await readFile(filePath);
        res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
        res.end(body);
      } catch (err) {
        res.writeHead(404);
        res.end('not found');
      }
    });
    server.listen(PORT, () => resolve(server));
  });
}

async function run() {
  if (!existsSync(join(DIST, 'index.html'))) {
    console.error('dist/index.html not found — run `npm run build` first');
    process.exit(1);
  }

  // Read the untouched SPA shell before '/' is prerendered over it.
  const shell = await readFile(join(DIST, 'index.html'), 'utf-8');
  for (const route of SHELL_ROUTES) {
    const outPath = join(DIST, route.path.replace(/^\//, ''), 'index.html');
    await mkdir(dirname(outPath), { recursive: true });
    await writeFile(outPath, shellWithMeta(shell, route), 'utf-8');
    console.log(`  ✓ wrote preview tags for ${route.path} -> ${outPath.replace(DIST, 'dist')}`);
  }

  const server = await startServer();
  const browser = await puppeteer.launch(launchOptions);

  try {
    for (const route of ROUTES) {
      const page = await browser.newPage();
      await page.setViewport({ width: 1280, height: 800 });
      const url = `http://localhost:${PORT}${route}`;
      await page.goto(url, { waitUntil: 'networkidle0', timeout: 30000 });
      // Give usePageMeta's useEffect a tick to flush
      await new Promise((r) => setTimeout(r, 200));

      // Strip the <script type="module"> that re-hydrates; keep asset <script>s
      // Actually keep all scripts — hydration needs them.
      const html = await page.evaluate(() => {
        // Add marker so main.jsx uses hydrateRoot
        return '<!DOCTYPE html>' + document.documentElement.outerHTML;
      });
      await page.close();

      const outPath =
        route === '/'
          ? join(DIST, 'index.html')
          : join(DIST, route.replace(/^\//, ''), 'index.html');

      await mkdir(dirname(outPath), { recursive: true });
      await writeFile(outPath, html, 'utf-8');
      console.log(`  ✓ prerendered ${route} -> ${outPath.replace(DIST, 'dist')}`);
    }
  } finally {
    await browser.close();
    server.close();
  }
  console.log(`prerendered ${ROUTES.length} routes`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
