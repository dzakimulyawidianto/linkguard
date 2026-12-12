import { NextResponse } from 'next/server';

const PROTECTED_BRANDS = [
  'google.com', 'facebook.com', 'instagram.com', 'paypal.com',
  'microsoft.com', 'apple.com', 'github.com', 'vercel.com',
  'bca.co.id', 'bri.co.id', 'mandiri.co.id', 'bni.co.id',
  'tokopedia.com', 'shopee.co.id', 'dana.id', 'ovo.id'
];

const RISKY_TLDS = [
  '.xyz', '.top', '.tk', '.ml', '.ga', '.cf', '.gq',
  '.zip', '.mov', '.click', '.link', '.work', '.cfd', '.sbs'
];

const SUSPICIOUS_KEYWORDS = [
  'login', 'verify', 'update', 'secure', 'account', 'banking',
  'confirm', 'suspend', 'wallet', 'claim', 'hadiah', 'dana-kaget'
];

function levenshtein(a, b) {
  const matrix = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 0; j <= b.length; j++) matrix[0][j] = j;
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      matrix[i][j] = Math.min(
        matrix[i - 1][j] + 1,
        matrix[i][j - 1] + 1,
        matrix[i - 1][j - 1] + cost
      );
    }
  }
  return matrix[a.length][b.length];
}

function isPrivateHost(hostname) {
  const host = hostname.toLowerCase();
  return (
    host === 'localhost' ||
    host === '[::1]' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[0-1])\.|0\.0\.0\.0|169\.254\.)/.test(host)
  );
}

export async function POST(req) {
  try {
    let { url } = await req.json();
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ error: 'Masukkan URL yang valid.' }, { status: 400 });
    }

    url = url.trim();
    if (!/^https?:\/\//i.test(url)) {
      url = 'http://' + url;
    }

    const chain = [];
    let currentUrl = url;
    let pageTitle = '';
    let serverHeader = '';
    const maxHops = 10;

    for (let hop = 0; hop < maxHops; hop++) {
      let parsed;
      try {
        parsed = new URL(currentUrl);
      } catch {
        return NextResponse.json({ error: 'Format URL tidak valid.' }, { status: 400 });
      }

      if (!['http:', 'https:'].includes(parsed.protocol) || isPrivateHost(parsed.hostname)) {
        return NextResponse.json(
          { error: 'Akses ditolak: Protokol tidak didukung atau mengarah ke IP internal (Anti-SSRF).' },
          { status: 403 }
        );
      }

      const startTime = Date.now();
      const res = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        headers: {
          'User-Agent': 'Mozilla/5.0 (compatible; LinkGuard-Security-Scanner/1.0)'
        },
        signal: AbortSignal.timeout(6000)
      });
      const durationMs = Date.now() - startTime;

      const location = res.headers.get('location');
      const resolvedNext = location ? new URL(location, currentUrl).href : null;

      chain.push({
        step: hop + 1,
        url: currentUrl,
        host: parsed.hostname,
        protocol: parsed.protocol.replace(':', '').toUpperCase(),
        status: res.status,
        statusText: res.statusText || (res.status === 200 ? 'OK' : 'Redirect'),
        durationMs,
        nextLocation: resolvedNext
      });

      if ([301, 302, 303, 307, 308].includes(res.status) && resolvedNext) {
        currentUrl = resolvedNext;
      } else {
        serverHeader = res.headers.get('server') || 'Hidden / Unknown';
        const contentType = res.headers.get('content-type') || '';
        if (contentType.includes('text/html')) {
          const html = await res.text();
          const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
          pageTitle = titleMatch ? titleMatch[1].trim().slice(0, 120) : 'No Title Found';
        } else {
          pageTitle = `Non-HTML Resource (${contentType.split(';')[0] || 'Unknown'})`;
        }
        break;
      }
    }

    // Analisis Heuristik URL Tujuan Akhir
    const finalParsed = new URL(currentUrl);
    const domain = finalParsed.hostname.replace(/^www\./, '').toLowerCase();
    const fullLower = currentUrl.toLowerCase();
    const findings = [];
    let riskScore = 0;

    if (finalParsed.protocol === 'http:') {
      findings.push({
        level: 'warning',
        text: 'Koneksi tidak terenkripsi (HTTP biasa tanpa SSL/TLS).'
      });
      riskScore += 25;
    } else {
      findings.push({
        level: 'safe',
        text: 'Menggunakan koneksi terenkripsi HTTPS.'
      });
    }

    if (domain.startsWith('xn--')) {
      findings.push({
        level: 'danger',
        text: 'Terdeteksi IDN Homograph / Punycode (xn--) yang sering dipakai menyamar sebagai domain resmi.'
      });
      riskScore += 45;
    }

    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) {
      findings.push({
        level: 'danger',
        text: 'URL tujuan mengarah langsung ke alamat IP mentah tanpa nama domain.'
      });
      riskScore += 40;
    }

    if (RISKY_TLDS.some((tld) => domain.endsWith(tld))) {
      findings.push({
        level: 'warning',
        text: `Ekstensi domain (${domain.slice(domain.lastIndexOf('.'))}) sering disalahgunakan untuk kampanye phishing/spam.`
      });
      riskScore += 25;
    }

    if (finalParsed.username || url.includes('@')) {
      findings.push({
        level: 'danger',
        text: 'Terdapat simbol "@" pada struktur URL (teknik mengaburkan domain tujuan asli).'
      });
      riskScore += 45;
    }

    const subdomainCount = domain.split('.').length - 2;
    if (subdomainCount >= 3) {
      findings.push({
        level: 'warning',
        text: `Struktur subdomain terlalu dalam (${subdomainCount} level), umum ditemukan pada link phishing.`
      });
      riskScore += 20;
    }

    const matchedKeywords = SUSPICIOUS_KEYWORDS.filter((kw) => fullLower.includes(kw));
    if (matchedKeywords.length > 0 && !PROTECTED_BRANDS.includes(domain)) {
      findings.push({
        level: 'warning',
        text: `Mengandung kata kunci sensitif pada URL: ${matchedKeywords.join(', ')}.`
      });
      riskScore += 15;
    }

    // Cek Typosquatting terhadap merek terkenal
    for (const brand of PROTECTED_BRANDS) {
      if (domain !== brand) {
        const dist = levenshtein(domain, brand);
        if (dist > 0 && dist <= 2) {
          findings.push({
            level: 'danger',
            text: `Potensi Typosquatting! Domain sangat mirip dengan situs resmi "${brand}".`
          });
          riskScore += 50;
          break;
        }
      }
    }

    if (chain.length > 3) {
      findings.push({
        level: 'warning',
        text: `Terdeteksi rantai redirect panjang (${chain.length} lompatan) untuk menyembunyikan tujuan akhir.`
      });
      riskScore += 15;
    }

    riskScore = Math.min(100, riskScore);
    let verdict = 'LOW RISK';
    if (riskScore >= 50) verdict = 'HIGH RISK';
    else if (riskScore >= 20) verdict = 'SUSPICIOUS';

    return NextResponse.json({
      initialUrl: url,
      finalUrl: currentUrl,
      finalDomain: domain,
      pageTitle,
      serverHeader,
      totalHops: chain.length,
      riskScore,
      verdict,
      findings,
      chain
    });
  } catch (err) {
    return NextResponse.json(
      { error: 'Gagal menjangkau URL target (Timeout atau domain tidak aktif).' },
      { status: 500 }
    );
  }
}