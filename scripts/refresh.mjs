import fs from 'node:fs';

const res = await fetch('https://zeusai.pro/research/open-dataset.json');
if (!res.ok) throw new Error(`Failed to fetch dataset: ${res.status}`);
const data = await res.json();
const csvRes = await fetch('https://zeusai.pro/research/open-dataset.csv');
if (!csvRes.ok) throw new Error(`Failed to fetch CSV: ${csvRes.status}`);
const csv = await csvRes.text();

fs.mkdirSync('data', { recursive: true });
fs.writeFileSync('data/ai-readiness-index.json', JSON.stringify(data, null, 2) + '\n');
fs.writeFileSync('data/ai-readiness-index.csv', csv);

const s = data.summary || {};
const total = s.totalScanned || (data.entries || []).length;
const avg = s.globalAvgScore || 0;
const llmsPct = s.publishingLlmsTxtPct || 0;
const plat = s.platinumBrandsCount || 0;
const pubRfc = new Date(data.generatedAt || Date.now()).toUTCString();

const rssItems = [
  {
    title: `State of AI-Search Readiness 2026 Snapshot (${total} Live Domains · Mean ${avg}/100)`,
    link: 'https://zeusai.pro/research/state-of-ai-search',
    desc: `CC-BY-4.0 empirical dataset covering ${total} live websites: ${llmsPct}% publish /llms.txt, ${plat} brands reach Platinum (90-100/100).`,
  },
  ...(data.industries || []).map((ind) => ({
    title: `${ind.name} AI-Readiness Benchmark (${ind.count} Sites · Avg ${ind.avgScore}/100)`,
    link: `https://zeusai.pro/index/category/${ind.slug}`,
    desc: `${ind.llmsPct}% publish /llms.txt across ${ind.count} audited ${ind.name} domains.`,
  })),
];

const esc = (x) => String(x || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const feedXml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>AI-Readiness Open Dataset (CC-BY-4.0) · ZeusAI Mirror</title>
    <link>https://ruffy80.github.io/ai-readiness-open-dataset/</link>
    <atom:link href="https://ruffy80.github.io/ai-readiness-open-dataset/feed.xml" rel="self" type="application/rss+xml"/>
    <description>Daily open-data benchmark of global websites for ChatGPT Search, Perplexity, Claude &amp; Google AI Overviews. Source: https://zeusai.pro/research/state-of-ai-search</description>
    <language>en-us</language>
    <lastBuildDate>${esc(pubRfc)}</lastBuildDate>
${rssItems.map((it) => `    <item>
      <title>${esc(it.title)}</title>
      <link>${esc(it.link)}</link>
      <guid isPermaLink="true">${esc(it.link)}</guid>
      <description>${esc(it.desc)}</description>
      <pubDate>${esc(pubRfc)}</pubDate>
    </item>`).join('\n')}
  </channel>
</rss>
`;
fs.writeFileSync('feed.xml', feedXml);
console.log(`Updated dataset (${total} domains) and feed.xml (${rssItems.length} items)`);
