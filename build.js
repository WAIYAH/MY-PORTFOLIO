/* ============================================================
   LUCKY NAKOLA PORTFOLIO — Static Site Build
   Zero third-party runtime deps. Assembles src/ -> dist/.
   Usage: node build.js
   ============================================================ */

'use strict';

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT = __dirname;
const SRC_DIR = path.join(ROOT, 'src');
const PAGES_DIR = path.join(SRC_DIR, 'pages');
const PARTIALS_DIR = path.join(SRC_DIR, 'partials');
const DIST_DIR = path.join(ROOT, 'dist');

const site = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'data', 'site.json'), 'utf8'));
const pages = JSON.parse(fs.readFileSync(path.join(SRC_DIR, 'data', 'pages.json'), 'utf8'));

const INCLUDE_RE = /<!--#include\s+"([^"]+)"-->/g;
const TOKEN_RE = /\{\{(\w+)\}\}/g;

function toPosix(p) {
  return p.split(path.sep).join('/');
}

function walkHtmlFiles(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...walkHtmlFiles(full));
    } else if (entry.name.endsWith('.html')) {
      out.push(full);
    }
  }
  return out;
}

function resolveIncludes(content, seen) {
  let result = content;
  let pass = 0;
  while (INCLUDE_RE.test(result)) {
    INCLUDE_RE.lastIndex = 0;
    pass += 1;
    if (pass > 5) throw new Error('Include resolution exceeded max depth (possible circular include).');
    result = result.replace(INCLUDE_RE, (_, includePath) => {
      const partialFile = path.join(SRC_DIR, includePath);
      if (!fs.existsSync(partialFile)) {
        throw new Error(`Include not found: "${includePath}" (resolved to ${partialFile})`);
      }
      return fs.readFileSync(partialFile, 'utf8');
    });
  }
  INCLUDE_RE.lastIndex = 0;
  return result;
}

// Stable entity IDs. The company site (nakolaexpertsystems.com) declares the
// same two IDs, so search and AI engines can join Lucky and the company into
// one founder/organisation pair. Never change them without changing both sites.
const PERSON_ID = `${site.domain}/#person`;
const WEBSITE_ID = `${site.domain}/#website`;
const ORG_ID = `${site.nesUrl.replace(/\/$/, '')}/#organization`;

function pageUrl(meta) {
  return meta.path === '' ? `${site.domain}/` : `${site.domain}/${meta.path}`;
}

function buildJsonLd(meta) {
  const graph = [
    {
      '@type': 'Person',
      '@id': PERSON_ID,
      name: site.author,
      alternateName: 'Lucky Loonkishu Nakola',
      url: `${site.domain}/`,
      image: `${site.domain}${site.personImage}`,
      jobTitle: 'Software Engineer & AI Innovator',
      email: `mailto:${site.email}`,
      address: { '@type': 'PostalAddress', addressLocality: 'Nairobi', addressCountry: 'KE' },
      homeLocation: { '@type': 'Place', name: 'Nairobi, Kenya' },
      worksFor: { '@id': ORG_ID },
      knowsAbout: [
        'Full-Stack Development', 'Artificial Intelligence', 'Machine Learning', 'Cloud Architecture',
        'Python', 'Next.js', 'JavaScript', 'PHP', 'SQL',
      ],
      sameAs: [site.githubUrl, site.linkedinUrl, site.youtubeUrl, site.tiktokUrl, site.facebookUrl],
    },
    {
      '@type': 'WebSite',
      '@id': WEBSITE_ID,
      url: `${site.domain}/`,
      name: `${site.author}, Software Engineer & AI Innovator`,
      inLanguage: 'en',
      publisher: { '@id': PERSON_ID },
    },
    // Just enough of the company for this graph to stand alone; its full
    // record lives on nakolaexpertsystems.com under the same @id.
    {
      '@type': 'Organization',
      '@id': ORG_ID,
      name: site.nesName,
      url: site.nesUrl,
      founder: { '@id': PERSON_ID },
    },
  ];

  if ((meta.schemas || []).includes('ProfilePage')) {
    graph.push({
      '@type': 'ProfilePage',
      '@id': `${pageUrl(meta)}#webpage`,
      url: pageUrl(meta),
      name: meta.title,
      isPartOf: { '@id': WEBSITE_ID },
      mainEntity: { '@id': PERSON_ID },
    });
  }

  // "<" escaped so no string in the data can close the script element early.
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">\n${json}\n</script>`;
}

function substituteTokens(content, data, filePathForErrors) {
  const out = content.replace(TOKEN_RE, (match, key) => {
    if (Object.prototype.hasOwnProperty.call(data, key)) return String(data[key]);
    throw new Error(`Unresolved token "{{${key}}}" in ${filePathForErrors}`);
  });
  return out;
}

function buildPage(fullPath) {
  const relPathPosix = toPosix(path.relative(PAGES_DIR, fullPath));

  if (relPathPosix === 'cv/print.html') {
    const outPath = path.join(DIST_DIR, relPathPosix);
    fs.mkdirSync(path.dirname(outPath), { recursive: true });
    fs.copyFileSync(fullPath, outPath);
    return;
  }

  const meta = pages[relPathPosix];
  if (!meta) {
    throw new Error(`No entry in src/data/pages.json for page "${relPathPosix}" — add one before building.`);
  }

  const depth = relPathPosix.split('/').length - 1;
  const base = depth > 0 ? '../'.repeat(depth) : '';

  const canonicalUrl = pageUrl(meta);
  const ogImagePath = meta.ogImage || site.defaultOgImage;
  const ogImage = `${site.domain}${ogImagePath}`;
  const robotsMeta = meta.noindex ? '<meta name="robots" content="noindex, follow">' : '';
  const jsonLdBlock = buildJsonLd(meta);

  const data = {
    ...site,
    base,
    title: meta.title,
    description: meta.description,
    canonicalUrl,
    ogImage,
    robotsMeta,
    jsonLdBlock,
  };

  let content = fs.readFileSync(fullPath, 'utf8');
  content = resolveIncludes(content);
  content = substituteTokens(content, data, relPathPosix);

  const outPath = path.join(DIST_DIR, relPathPosix);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, content, 'utf8');
}

function copyDir(srcDir, destDir) {
  if (!fs.existsSync(srcDir)) return;
  fs.cpSync(srcDir, destDir, { recursive: true });
}

function buildSitemapAndRobots() {
  const today = new Date().toISOString().slice(0, 10);
  const urls = Object.values(pages)
    .filter(m => !m.excludeFromSitemap && !m.noindex)
    .map(m => `  <url>\n    <loc>${pageUrl(m)}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${m.changefreq || 'monthly'}</changefreq>\n    <priority>${m.priority || '0.5'}</priority>\n  </url>`)
    .join('\n');

  const sitemap = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'sitemap.xml'), sitemap, 'utf8');

  // Same policy as nakolaexpertsystems.com: open to search engines and AI search
  // assistants, closed to AI training crawlers; keep pages out of results with
  // noindex instead.
  const robots = [
    "# AI model-training crawlers: blocked (owner's decision, 2026-12-08).",
    'User-agent: GPTBot',
    'User-agent: ClaudeBot',
    'User-agent: Google-Extended',
    'User-agent: Applebot-Extended',
    'User-agent: CCBot',
    'User-agent: Meta-ExternalAgent',
    'User-agent: Bytespider',
    'Disallow: /',
    '',
    'User-agent: Googlebot',
    'User-agent: Bingbot',
    'User-agent: DuckDuckBot',
    'User-agent: Applebot',
    'User-agent: OAI-SearchBot',
    'User-agent: PerplexityBot',
    'User-agent: Claude-SearchBot',
    'Allow: /',
    '',
    'User-agent: *',
    'Allow: /',
    '',
    `Sitemap: ${site.domain}/sitemap.xml`,
    '',
  ].join('\n');
  fs.writeFileSync(path.join(DIST_DIR, 'robots.txt'), robots, 'utf8');
}

// Pages are served at clean URLs (/about), which is what the canonical tags
// and sitemap use. Old .html links get a permanent 301 instead of Cloudflare's
// default temporary 307, so search engines move their index across.
function buildRedirects() {
  const lines = ['/index.html / 301'];
  for (const [file, meta] of Object.entries(pages)) {
    if (file === 'index.html' || meta.noindex) continue;
    lines.push(`/${file} /${meta.path} 301`);
  }
  lines.push('/cv/print.html /cv/print 301');
  fs.writeFileSync(path.join(DIST_DIR, '_redirects'), `${lines.join('\n')}\n`, 'utf8');
}

function buildTailwind() {
  const input = path.join(SRC_DIR, 'tailwind-input.css');
  const output = path.join(DIST_DIR, 'css', 'tailwind.css');
  fs.mkdirSync(path.dirname(output), { recursive: true });
  execSync(
    `npx tailwindcss -c "${path.join(ROOT, 'tailwind.config.js')}" -i "${input}" -o "${output}" --minify`,
    { stdio: 'inherit', cwd: ROOT }
  );
}

function main() {
  console.log('[build] cleaning dist/ ...');
  fs.rmSync(DIST_DIR, { recursive: true, force: true });
  fs.mkdirSync(DIST_DIR, { recursive: true });

  console.log('[build] rendering pages ...');
  const htmlFiles = walkHtmlFiles(PAGES_DIR);
  htmlFiles.forEach(buildPage);
  console.log(`[build] rendered ${htmlFiles.length} pages`);

  console.log('[build] copying static assets ...');
  copyDir(path.join(ROOT, 'css'), path.join(DIST_DIR, 'css'));
  copyDir(path.join(ROOT, 'js'), path.join(DIST_DIR, 'js'));
  copyDir(path.join(ROOT, 'img'), path.join(DIST_DIR, 'img'));
  copyDir(path.join(ROOT, 'pdf'), path.join(DIST_DIR, 'pdf'));

  const headersFile = path.join(ROOT, '_headers');
  if (fs.existsSync(headersFile)) {
    fs.copyFileSync(headersFile, path.join(DIST_DIR, '_headers'));
  }

  console.log('[build] compiling Tailwind CSS ...');
  buildTailwind();

  console.log('[build] generating sitemap.xml + robots.txt + _redirects ...');
  buildSitemapAndRobots();
  buildRedirects();

  const totalBytes = walkHtmlFiles(DIST_DIR).length;
  console.log(`[build] done. ${totalBytes} HTML files written to dist/`);
}

try {
  main();
} catch (err) {
  console.error('[build] FAILED:', err.message);
  process.exit(1);
}
