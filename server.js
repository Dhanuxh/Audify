const express = require('express');
const { JSDOM } = require('jsdom');
const { Readability } = require('@mozilla/readability');
const path = require('path');
const cors = require('cors');
const puppeteer = require('puppeteer-core');
const multer = require('multer');
const pdfParse = require('pdf-parse');
const { MsEdgeTTS, OUTPUT_FORMAT } = require('msedge-tts');
const { EPub } = require('epub2');
const cheerio = require('cheerio');
const fs = require('fs');
const os = require('os');

// Multer config for Document uploads (in-memory, max 50MB)
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 50 * 1024 * 1024 } });

const app = express();
const PORT = process.env.PORT || 3000;

// Find Chrome executable
const CHROME_PATH = [
  'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
  'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
  process.env.LOCALAPPDATA + '\\Google\\Chrome\\Application\\chrome.exe',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium-browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
].find(p => { try { return require('fs').existsSync(p); } catch { return false; } });

console.log(`  Chrome path: ${CHROME_PATH || 'NOT FOUND'}`);

// Puppeteer browser pool
let browserInstance = null;
async function getBrowser() {
  if (!CHROME_PATH) throw new Error('Chrome not found on system');
  if (browserInstance && browserInstance.isConnected()) return browserInstance;
  browserInstance = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-blink-features=AutomationControlled',
      '--disable-infobars',
      '--window-size=1280,720',
    ],
  });
  return browserInstance;
}

// Fetch page content using a real browser (for Cloudflare-protected sites)
async function fetchWithBrowser(url, waitMs = 15000) {
  const browser = await getBrowser();
  const page = await browser.newPage();
  
  try {
    await page.setUserAgent('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36');
    await page.setViewport({ width: 1280, height: 720 });
    
    // Navigate and wait for content to load
    await page.goto(url, { waitUntil: 'networkidle2', timeout: 30000 });
    
    // Wait for Cloudflare challenge to resolve (if present)
    const title = await page.title();
    if (title === 'Just a moment...' || title.includes('Checking')) {
      console.log('  Cloudflare challenge detected, waiting...');
      // Wait for the challenge to clear (up to 20s)
      await page.waitForFunction(
        () => document.title !== 'Just a moment...' && !document.title.includes('Checking'),
        { timeout: 20000 }
      ).catch(() => {});
      // Extra wait for content to render
      await new Promise(r => setTimeout(r, 3000));
    }
    
    // Wait a bit for dynamic content to render
    await new Promise(r => setTimeout(r, waitMs > 5000 ? 2000 : 1000));
    
    const finalUrl = page.url();
    const html = await page.content();
    
    return { html, url: finalUrl };
  } finally {
    await page.close().catch(() => {});
  }
}

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Proxy endpoint to fetch and parse web content
app.post('/api/fetch', async (req, res) => {
  try {
    const { url, forceBrowser } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    let html, finalUrl;
    let usedBrowser = false;

    if (forceBrowser && CHROME_PATH) {
      // Skip fast fetch, go directly to browser
      console.log(`  [Browser] Fetching: ${url}`);
      const result = await fetchWithBrowser(url);
      html = result.html;
      finalUrl = result.url;
      usedBrowser = true;
    } else {
      // Try fast fetch first
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(url, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timeout);

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('application/xhtml')) {
        return res.status(400).json({ error: 'URL does not point to an HTML page' });
      }

      html = await response.text();
      finalUrl = response.url || url;

      // Detect Cloudflare challenge or bot block
      const isCfChallenge = html.includes('<title>Just a moment...</title>') ||
                            html.includes('cf-mitigated') ||
                            html.includes('challenge-platform') ||
                            (response.status === 403 && html.includes('cloudflare'));

      if (isCfChallenge && CHROME_PATH) {
        console.log(`  [Cloudflare detected] Retrying with browser: ${url}`);
        try {
          const result = await fetchWithBrowser(url);
          html = result.html;
          finalUrl = result.url;
          usedBrowser = true;
        } catch (browserErr) {
          console.error('  Browser fallback failed:', browserErr.message);
          // Continue with the CF challenge HTML — might be useless but let's try
        }
      }
    }

    const dom = new JSDOM(html, { url: finalUrl });
    const document = dom.window.document;

    // Check if we still got a Cloudflare page
    if (document.title === 'Just a moment...' || document.title === 'Attention Required! | Cloudflare') {
      return res.json({
        success: false,
        error: 'This site is protected by Cloudflare. The challenge could not be bypassed automatically. Try the Website View to manually pass the challenge, then import text.',
        cloudflare: true,
      });
    }

    // Try to extract readable content
    const reader = new Readability(document.cloneNode ? document : dom.window.document, {
      charThreshold: 50,
    });
    const article = reader.parse();

    // Try to detect next page link
    let nextPage = null;
    const doc2 = new JSDOM(html, { url: finalUrl }).window.document;
    
    // Check rel="next"
    const relNext = doc2.querySelector('link[rel="next"]') || doc2.querySelector('a[rel="next"]');
    if (relNext) {
      nextPage = relNext.href || relNext.getAttribute('href');
    }

    // Check for common "next" link patterns
    if (!nextPage) {
      const nextPatterns = ['next', 'next page', 'next chapter', 'continue', 'older posts', '\u2192', '\u00BB', '\u203A'];
      const allLinks = doc2.querySelectorAll('a');
      for (const link of allLinks) {
        const text = (link.textContent || '').trim().toLowerCase();
        if (nextPatterns.some(p => text === p || text.includes(p))) {
          try {
            nextPage = new URL(link.getAttribute('href'), finalUrl).href;
          } catch (e) {
            nextPage = link.getAttribute('href');
          }
          break;
        }
      }
    }

    // Extract all links from the page for navigation
    const links = [];
    const allAnchors = doc2.querySelectorAll('a[href]');
    allAnchors.forEach(a => {
      try {
        const href = new URL(a.getAttribute('href'), finalUrl).href;
        const text = (a.textContent || '').trim().substring(0, 100);
        if (text && href.startsWith('http')) {
          links.push({ href, text });
        }
      } catch (e) { /* skip invalid URLs */ }
    });

    // Extract images
    const images = [];
    const imgElements = doc2.querySelectorAll('img[src]');
    imgElements.forEach(img => {
      try {
        const src = new URL(img.getAttribute('src'), finalUrl).href;
        const alt = img.getAttribute('alt') || '';
        images.push({ src, alt });
      } catch (e) { /* skip */ }
    });

    res.json({
      success: true,
      title: article?.title || doc2.title || 'Untitled',
      content: article?.content || '<p>Could not extract readable content from this page.</p>',
      textContent: article?.textContent || '',
      excerpt: article?.excerpt || '',
      byline: article?.byline || '',
      siteName: article?.siteName || '',
      url: finalUrl,
      nextPage,
      links: links.slice(0, 50),
      images: images.slice(0, 20),
      wordCount: (article?.textContent || '').split(/\s+/).filter(Boolean).length,
      lang: article?.lang || doc2.documentElement?.lang || 'en',
      usedBrowser,
    });
  } catch (err) {
    console.error('Fetch error:', err.message);
    res.status(500).json({ 
      error: err.name === 'AbortError' ? 'Request timed out' : err.message 
    });
  }
});

// Dedicated browser-fetch endpoint
app.post('/api/fetch-browser', async (req, res) => {
  if (!CHROME_PATH) return res.status(501).json({ error: 'Browser not configured' });
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL is required' });
    const result = await fetchWithBrowser(url);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Document upload endpoint (PDF or EPUB)
app.post('/api/upload-document', upload.single('document'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const filename = req.file.originalname.toLowerCase();
    let text = '';
    let title = filename.replace(/\.(pdf|epub)$/i, '') || 'Uploaded Document';
    let author = '';
    let pages = 0;
    let paragraphs = [];

    if (filename.endsWith('.pdf')) {
      const data = await pdfParse(req.file.buffer);
      text = data.text || '';
      pages = data.numpages || 0;
      if (data.info?.Title) title = data.info.Title;
      author = data.info?.Author || '';
      
      paragraphs = text.split(/\n\s*\n/).filter(p => p.trim());
    } else if (filename.endsWith('.epub')) {
      // EPUB parsing
      const tempPath = path.join(os.tmpdir(), `upload-${Date.now()}-${Math.random().toString(36).slice(2)}.epub`);
      fs.writeFileSync(tempPath, req.file.buffer);

      try {
        const epub = await EPub.createAsync(tempPath);
        title = epub.metadata.title || title;
        author = epub.metadata.creator || author;

        let contentHtml = '';
        for (const chapter of epub.flow) {
          try {
            const html = await epub.getChapterAsync(chapter.id);
            const $ = cheerio.load(html);
            // Replace br tags with spaces
            $('br').replaceWith(' ');
            
            // Extract text block by block
            $('h1, h2, h3, h4, p, div, li').each((i, el) => {
               const pText = $(el).text().replace(/\s+/g, ' ').trim();
               if (pText && pText.length > 2) { // filter out overly short cruft
                 paragraphs.push(pText);
               }
            });
          } catch (e) {
             console.warn(`Could not read chapter ${chapter.id}`);
          }
        }
        text = paragraphs.join('\n\n');
      } finally {
        fs.unlinkSync(tempPath);
      }
    } else {
       return res.status(400).json({ error: 'Unsupported file type. Please upload a PDF or EPUB.' });
    }

    // Convert plain text to HTML paragraphs for the reader
    const content = paragraphs.map(p => {
      const cleaned = p.replace(/\n/g, ' ').replace(/\s+/g, ' ').trim();
      return `<p>${cleaned}</p>`;
    }).join('\n');

    const wordCount = text.split(/\s+/).filter(Boolean).length;

    res.json({
      success: true,
      title,
      content,
      textContent: text,
      byline: author,
      siteName: filename.endsWith('.pdf') ? 'PDF Document' : 'EPUB eBook',
      excerpt: paragraphs[0]?.substring(0, 200) || '',
      url: `document://${req.file.originalname}`,
      nextPage: null,
      links: [],
      images: [],
      wordCount,
      pages,
      lang: 'en',
    });
  } catch (err) {
    console.error('Document parse error:', err.message);
    res.status(500).json({ error: 'Failed to parse PDF: ' + err.message });
  }
});

// Search endpoint (DuckDuckGo HTML)
app.post('/api/search', async (req, res) => {
  try {
    const { query } = req.body;
    if (!query) {
      return res.status(400).json({ error: 'Query is required' });
    }

    const searchUrl = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const response = await fetch(searchUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      },
    });

    const html = await response.text();
    const dom = new JSDOM(html);
    const document = dom.window.document;

    const results = [];
    const resultElements = document.querySelectorAll('.result');
    resultElements.forEach(el => {
      const titleEl = el.querySelector('.result__title a, .result__a');
      const snippetEl = el.querySelector('.result__snippet');
      const urlEl = el.querySelector('.result__url');

      if (titleEl) {
        let href = titleEl.getAttribute('href') || '';
        // DuckDuckGo wraps URLs in redirect
        if (href.includes('uddg=')) {
          try {
            const urlParam = new URL(href, 'https://duckduckgo.com').searchParams.get('uddg');
            if (urlParam) href = urlParam;
          } catch (e) { /* use original */ }
        }

        results.push({
          title: (titleEl.textContent || '').trim(),
          url: href,
          snippet: (snippetEl?.textContent || '').trim(),
          displayUrl: (urlEl?.textContent || '').trim(),
        });
      }
    });

    res.json({
      success: true,
      query,
      results: results.slice(0, 15),
    });
  } catch (err) {
    console.error('Search error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

// Full-page proxy for iframe website viewing
app.get('/proxy-page', async (req, res) => {
  try {
    const targetUrl = req.query.url;
    if (!targetUrl) {
      return res.status(400).send('<html><body style="font-family:system-ui;padding:40px;color:#888;background:#111;"><h2>URL parameter required</h2></body></html>');
    }

    let html, finalUrl;

    // Try fast fetch first
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);

      const response = await fetch(targetUrl, {
        signal: controller.signal,
        redirect: 'follow',
        headers: {
          'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
        },
      });
      clearTimeout(timeout);

      html = await response.text();
      finalUrl = response.url || targetUrl;

      // Detect Cloudflare challenge
      const isCfChallenge = html.includes('<title>Just a moment...</title>') ||
                            html.includes('challenge-platform') ||
                            (response.status === 403 && html.includes('cloudflare'));

      if (isCfChallenge && CHROME_PATH) {
        console.log(`  [Proxy] Cloudflare detected, using browser: ${targetUrl}`);
        const result = await fetchWithBrowser(targetUrl);
        html = result.html;
        finalUrl = result.url;
      }
    } catch (fetchErr) {
      // If fast fetch fails entirely, try browser
      if (CHROME_PATH) {
        console.log(`  [Proxy] Fetch failed, trying browser: ${targetUrl}`);
        const result = await fetchWithBrowser(targetUrl);
        html = result.html;
        finalUrl = result.url;
      } else {
        throw fetchErr;
      }
    }

    const escapedUrl = finalUrl.replace(/'/g, "\\'").replace(/\\/g, "\\\\");

    // Inject <base> tag so relative URLs resolve to the original domain
    const baseTag = `<base href="${finalUrl}">`;
    if (/<head[\s>]/i.test(html)) {
      html = html.replace(/<head([^>]*)>/i, `<head$1>\n${baseTag}`);
    } else if (/<html/i.test(html)) {
      html = html.replace(/<html([^>]*)>/i, `<html$1>\n<head>${baseTag}</head>`);
    } else {
      html = `<head>${baseTag}</head>\n${html}`;
    }

    // Inject helper script for text extraction and link proxying
    const helperScript = `
<script data-audify-helper="true">
(function() {
  // Text extraction via postMessage
  window.addEventListener('message', function(event) {
    if (event.data && event.data.type === 'extractText') {
      var text = document.body ? document.body.innerText : '';
      var title = document.title || '';
      var bodyHtml = document.body ? document.body.innerHTML : '';
      event.source.postMessage({
        type: 'extractedContent',
        title: title,
        text: text,
        html: bodyHtml,
        url: '${escapedUrl}'
      }, '*');
    }
  });

  // Intercept link clicks to stay within the proxy
  document.addEventListener('click', function(e) {
    var link = e.target.closest ? e.target.closest('a') : null;
    if (!link) return;
    var href = link.href;
    if (!href || href.startsWith('javascript:') || href.startsWith('#') || href.startsWith('mailto:')) return;
    if (href.startsWith('http')) {
      e.preventDefault();
      e.stopPropagation();
      // Notify parent of URL change
      try { window.parent.postMessage({ type: 'proxyNavigation', url: href }, '*'); } catch(ex) {}
      window.location.href = '/proxy-page?url=' + encodeURIComponent(href);
    }
  }, true);

  // Notify parent that page loaded
  try {
    window.parent.postMessage({ type: 'proxyLoaded', url: '${escapedUrl}', title: document.title || '' }, '*');
  } catch(ex) {}

  // Also notify after full load
  window.addEventListener('load', function() {
    try {
      window.parent.postMessage({ type: 'proxyLoaded', url: '${escapedUrl}', title: document.title || '' }, '*');
    } catch(ex) {}
  });
})();
</script>`;

    if (html.includes('</body>')) {
      html = html.replace('</body>', helperScript + '\n</body>');
    } else {
      html += helperScript;
    }

    // Serve with permissive headers
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('X-Frame-Options', 'ALLOWALL');
    res.removeHeader('Content-Security-Policy');
    res.send(html);
  } catch (err) {
    const errMsg = err.name === 'AbortError' ? 'Request timed out' : err.message;
    res.status(500).send(`
      <html>
      <body style="font-family:system-ui;padding:60px 40px;color:#aaa;background:#0a0a0f;text-align:center;">
        <h2 style="color:#f43f5e;margin-bottom:12px;">⚠️ Could not load page</h2>
        <p style="margin-bottom:8px;">${errMsg}</p>
        <p style="font-size:13px;color:#666;">The website may be blocking proxied access. Try opening it in a new tab.</p>
      </body>
      </html>
    `);
  }
});

// ==================== EDGE TTS (Neural Voices) ====================
let cachedVoices = null;

app.get('/api/tts/voices', async (req, res) => {
  try {
    if (!cachedVoices) {
      const tts = new MsEdgeTTS();
      cachedVoices = await tts.getVoices();
    }
    res.json({ success: true, voices: cachedVoices });
  } catch (err) {
    console.error('TTS voices error:', err.message);
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tts/speak', async (req, res) => {
  try {
    const { text, voice, rate, pitch, volume } = req.body;
    if (!text) return res.status(400).json({ error: 'Text is required' });

    const voiceName = voice || 'en-US-AriaNeural';
    const tts = new MsEdgeTTS();
    await tts.setMetadata(voiceName, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);

    const rateStr = rate ? `${rate > 0 ? '+' : ''}${Math.round((rate - 1) * 100)}%` : '+0%';
    const pitchStr = pitch ? `${pitch > 0 ? '+' : ''}${Math.round((pitch - 1) * 50)}Hz` : '+0Hz';

    // Escape characters that break SSML XML
    const safeText = text.replace(/[<>&'"]/g, c => {
      switch (c) {
        case '<': return '&lt;';
        case '>': return '&gt;';
        case '&': return '&amp;';
        case '\'': return '&apos;';
        case '"': return '&quot;';
      }
    });

    const { audioStream } = tts.toStream(safeText, { rate: rateStr, pitch: pitchStr });

    res.setHeader('Content-Type', 'audio/mpeg');
    res.setHeader('Transfer-Encoding', 'chunked');

    audioStream.pipe(res);
    audioStream.on('error', (err) => {
      console.error('TTS stream error:', err.message);
      if (!res.headersSent) res.status(500).json({ error: err.message });
    });
  } catch (err) {
    console.error('TTS speak error:', err.message);
    if (!res.headersSent) res.status(500).json({ error: err.message });
  }
});
// ==================== KOKORO TTS (AI Voices) ====================
const { execFile } = require('child_process');

let cachedKokoroVoices = null;

app.get('/api/tts/kokoro-voices', async (req, res) => {
  try {
    if (cachedKokoroVoices) return res.json({ success: true, voices: cachedKokoroVoices });

    // Spawn the ESM worker to get voices
    const child = execFile('node', [path.join(__dirname, 'kokoro-worker.mjs')], {
      cwd: __dirname,
      timeout: 30000,
    }, (err, stdout, stderr) => {
      if (err) return res.status(500).json({ error: err.message });
      try {
        const data = JSON.parse(stdout);
        if (data.success) {
          cachedKokoroVoices = data.voices;
          res.json({ success: true, voices: data.voices });
        } else {
          res.status(500).json({ error: data.error });
        }
      } catch (e) {
        res.status(500).json({ error: 'Failed to parse worker output' });
      }
    });
    child.stdin.write(JSON.stringify({ action: 'voices' }));
    child.stdin.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/tts/kokoro-speak', async (req, res) => {
  try {
    const { text, voice, speed } = req.body;
    if (!text) return res.status(400).json({ error: 'Text is required' });

    const child = execFile('node', [path.join(__dirname, 'kokoro-worker.mjs')], {
      cwd: __dirname,
      timeout: 60000,
      maxBuffer: 50 * 1024 * 1024, // 50MB for large audio
    }, (err, stdout, stderr) => {
      if (err) {
        console.error('Kokoro error:', stderr || err.message);
        return res.status(500).json({ error: err.message });
      }
      try {
        const data = JSON.parse(stdout);
        if (data.success && data.audio) {
          const audioBuffer = Buffer.from(data.audio, 'base64');
          res.setHeader('Content-Type', 'audio/wav');
          res.setHeader('Content-Length', audioBuffer.length);
          res.send(audioBuffer);
        } else {
          res.status(500).json({ error: data.error || 'Generation failed' });
        }
      } catch (e) {
        res.status(500).json({ error: 'Failed to parse worker output' });
      }
    });
    child.stdin.write(JSON.stringify({ text, voice: voice || 'af_heart', speed: speed || 1 }));
    child.stdin.end();
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
  console.log(`\n  🎧 Audify is running at http://localhost:${PORT}\n`);
});
