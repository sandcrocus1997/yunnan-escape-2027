import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { build as esbuild } from 'esbuild';
import { createAlbum } from './album-data.mjs';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const packageJson = JSON.parse(
  fs.readFileSync(path.join(root, 'package.json'), 'utf8'),
);
const releaseVersion = packageJson.version;
const sourceDirectories = ['styles'];
const rootFiles = [
  '404.html',
  'favicon.ico',
  'favicon.svg',
  'index.html',
  'noindex.html',
  'robots.txt',
];

function copyRecursive(source, target) {
  const stat = fs.statSync(source);
  if (stat.isDirectory()) {
    fs.mkdirSync(target, { recursive: true });
    for (const entry of fs.readdirSync(source))
      copyRecursive(path.join(source, entry), path.join(target, entry));
    return;
  }
  fs.mkdirSync(path.dirname(target), { recursive: true });
  fs.copyFileSync(source, target);
}

function imageMap(publicFiles) {
  const result = {};
  const allowed = new Set(['.gif', '.jpeg', '.jpg', '.png', '.svg', '.webp']);
  for (const relativePath of publicFiles.filter((name) =>
    name.startsWith('assets/images/'),
  )) {
    const filePath = path.join(root, relativePath);
    const extension = path.extname(filePath).toLowerCase();
    if (!allowed.has(extension)) continue;
    const size = fs.statSync(filePath).size;
    if (size > 768 * 1024) continue;
    const mime =
      extension === '.svg'
        ? 'image/svg+xml'
        : extension === '.jpg' || extension === '.jpeg'
          ? 'image/jpeg'
          : 'image/' + extension.slice(1);
    const relative = path.relative(root, filePath).split(path.sep).join('/');
    result[relative] =
      'data:' +
      mime +
      ';base64,' +
      fs.readFileSync(filePath).toString('base64');
  }
  return result;
}

function offlinePrelude(data, images) {
  const serializedData = JSON.stringify(data).replace(/</g, '\\u003c');
  const serializedImages = JSON.stringify(images).replace(/</g, '\\u003c');
  return `<script>globalThis.YUNNAN_DATA = ${serializedData}; globalThis.YUNNAN_IMAGES = ${serializedImages};</script>`;
}

function cacheBustedBundle(source, version) {
  if (!version) return source;
  const pathWithVersion = `./data/album-public.json?v=${encodeURIComponent(version)}`;
  return source.replace(
    /(['"])\.\/data\/album-public\.json\1/g,
    (match, quote) => `${quote}${pathWithVersion}${quote}`,
  );
}

async function bundle(entry, format, write, outfile, version = '') {
  if (!fs.existsSync(entry)) return '';
  const result = await esbuild({
    bundle: true,
    entryPoints: [entry],
    format,
    minify: false,
    outfile,
    platform: 'browser',
    target: ['es2020'],
    write: false,
  });
  const output = cacheBustedBundle(result.outputFiles[0].text, version);
  if (write) {
    fs.mkdirSync(path.dirname(outfile), { recursive: true });
    fs.writeFileSync(outfile, output);
    return '';
  }
  return output;
}

function versionedIndexHtml(html) {
  const version = encodeURIComponent(releaseVersion);
  return html
    .replace(
      /href=(['"])([^'"\s]*styles\/site\.css)(?:\?v=[^'"\s]*)?\1/i,
      `href="$2?v=${version}"`,
    )
    .replace(
      /src=(['"])([^'"\s]*scripts\/app\.mjs)(?:\?v=[^'"\s]*)?\1/i,
      `src="$2?v=${version}"`,
    )
    .replace(
      /(<main\b[^>]*)(>)/i,
      `$1 data-release-version="${releaseVersion}">$2`,
    );
}

function collectLocalImageReferences(value, references) {
  if (Array.isArray(value)) {
    value.forEach((entry) => collectLocalImageReferences(entry, references));
    return;
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach((entry) =>
      collectLocalImageReferences(entry, references),
    );
    return;
  }
  if (
    typeof value === 'string' &&
    /^assets\/.*\.(?:jpe?g|webp)$/i.test(value)
  ) {
    references.add(value);
  }
}

function assertAlbumAssets(rootPath, album) {
  const references = new Set();
  const sourceFiles = [
    'data/album-media.json',
    'data/album-place-media.json',
    'data/album-upgrade-media.json',
    'data/album-west-upgrade-media.json',
    'data/album-south-upgrade-media.json',
    'data/album-extras.json',
    'data/images.json',
    'data/guangxi-media.json',
  ];
  for (const relative of sourceFiles) {
    const absolute = path.join(rootPath, relative);
    if (!fs.existsSync(absolute)) continue;
    let data;
    try {
      data = JSON.parse(fs.readFileSync(absolute, 'utf8'));
    } catch (error) {
      throw new Error(`Cannot parse curated album data ${relative}: ${error.message}`);
    }
    collectLocalImageReferences(data, references);
  }
  collectLocalImageReferences(album, references);
  const invalid = [...references].filter((relative) => {
    const absolute = path.join(rootPath, relative);
    if (!fs.existsSync(absolute)) return true;
    const stat = fs.statSync(absolute);
    return !stat.isFile() || stat.size === 0;
  });
  if (invalid.length) {
    throw new Error(
      `Curated album references missing or empty JPEG/WebP assets:\n${invalid
        .sort()
        .map((relative) => ` - ${relative}`)
        .join('\n')}`,
    );
  }
  return [...references].sort();
}

async function createOfflineHtml(indexHtml, bundledApp, css, data, images) {
  let html = indexHtml;
  const styleTag = '<style data-offline="site-css">' + css + '</style>';
  const scriptTag =
    '<script type="module" data-offline="app">' + bundledApp + '</script>';
  html = html.replace(
    /<link[^>]+href=["'][^"']*styles\/site\.css[^"']*["'][^>]*>/gi,
    styleTag,
  );
  html = html.replace(
    /<script[^>]+src=["'][^"']*scripts\/app\.mjs[^"']*["'][^>]*><\/script>/gi,
    scriptTag,
  );
  html = html.replace(
    /<\/head>/i,
    () => offlinePrelude(data, images) + '</head>',
  );
  for (const name of ['assets/images/hero.jpg', 'assets/images/hero.webp']) {
    if (images[name]) html = html.replaceAll('./' + name, images[name]);
  }
  return (
    '<!-- Generated by npm run build. Source of truth remains the project files. -->\n' +
    html
  );
}

if (!fs.existsSync(path.join(root, 'index.html')))
  throw new Error('Cannot build without index.html');

// Build and validate the album model before touching the previous static
// output. A broken curated source must leave the last usable dist/ and offline
// artifacts available for recovery and diagnosis.
const album = createAlbum(root);
assertAlbumAssets(root, album);

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

for (const directory of sourceDirectories) {
  const source = path.join(root, directory);
  if (fs.existsSync(source)) copyRecursive(source, path.join(dist, directory));
}
for (const file of rootFiles) {
  const source = path.join(root, file);
  if (fs.existsSync(source)) copyRecursive(source, path.join(dist, file));
}
fs.writeFileSync(path.join(dist, '.nojekyll'), '');

const appEntry = path.join(root, 'scripts', 'app.mjs');
if (fs.existsSync(appEntry)) {
  await bundle(
    appEntry,
    'esm',
    true,
    path.join(dist, 'scripts', 'app.mjs'),
    releaseVersion,
  );
}

const data = { 'album-public.json': album };
const mediaFiles = [
  ...new Set([...album.photos, ...album.guangxi.photos].flatMap((photo) => [photo.src, photo.jpeg])),
];
const publicFiles = [
  ...mediaFiles,
  'assets/favicon.svg',
  'assets/site-qr.png',
  'assets/images/hero.jpg',
  'assets/images/hero.webp',
];
for (const file of new Set(publicFiles))
  copyRecursive(path.join(root, file), path.join(dist, file));
const images = imageMap([...new Set(publicFiles)]);
fs.mkdirSync(path.join(dist, 'data'), { recursive: true });
fs.writeFileSync(
  path.join(dist, 'data', 'album-public.json'),
  JSON.stringify(album),
);
const indexHtml = versionedIndexHtml(
  fs.readFileSync(path.join(root, 'index.html'), 'utf8'),
);
fs.writeFileSync(path.join(dist, 'index.html'), indexHtml);
const cssPath = path.join(root, 'styles', 'site.css');
const css = fs.existsSync(cssPath) ? fs.readFileSync(cssPath, 'utf8') : '';
const appBundle = fs.existsSync(appEntry)
  ? await bundle(appEntry, 'iife', false, undefined, releaseVersion)
  : '';
const offlineHtml = await createOfflineHtml(
  indexHtml,
  appBundle,
  css,
  data,
  images,
);
const deliverablesDirectory = path.join(root, 'deliverables');
fs.mkdirSync(deliverablesDirectory, { recursive: true });
fs.writeFileSync(
  path.join(deliverablesDirectory, 'Yunnan_Escape_2027_Offline.html'),
  offlineHtml,
);
fs.writeFileSync(
  path.join(dist, 'Yunnan_Escape_2027_Offline.html'),
  offlineHtml,
);
const deliverablesTarget = path.join(dist, 'deliverables');
for (const entry of fs.readdirSync(deliverablesDirectory)) {
  if (entry !== 'share-cards') {
    copyRecursive(path.join(deliverablesDirectory, entry), path.join(deliverablesTarget, entry));
  }
}
for (const group of [album.plans, album.guangxi.plans]) {
  for (const [index, plan] of group.entries()) {
    for (const extension of ['png', 'svg']) {
      const card = `share-cards/plan-${index + 1}-${plan.id}.${extension}`;
      const source = path.join(deliverablesDirectory, card);
      if (fs.existsSync(source)) copyRecursive(source, path.join(deliverablesTarget, card));
    }
  }
}
console.log(
  'build: OK dist=dist offline=deliverables/Yunnan_Escape_2027_Offline.html',
);
