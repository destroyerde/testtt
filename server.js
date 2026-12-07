const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer(async (req, res) => {
  if (req.method === 'POST' && req.url === '/translate') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', async () => {
      try {
        const { text } = JSON.parse(body || '{}');
        if (!text) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          return res.end(JSON.stringify({ error: 'Missing text' }));
        }
        const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=el&dt=t&q=${encodeURIComponent(text)}`;
        const r = await fetch(url);
        const data = await r.json();
        const translated = Array.isArray(data?.[0])
          ? data[0].map(seg => seg?.[0] || '').join('')
          : text;

        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ translated }));
      } catch (err) {
        res.writeHead(500, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Proxy translation failed' }));
      }
    });
    return;
  }

  const cleanUrl = (req.url || '/').split('?')[0];
  const filePath = path.join(__dirname, cleanUrl === '/' ? 'index.html' : cleanUrl);
  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(404);
      return res.end('Not found');
    }
    const ext = path.extname(filePath);
    const type = ext === '.html' ? 'text/html; charset=utf-8' : 'application/octet-stream';
    res.writeHead(200, { 'Content-Type': type });
    res.end(content);
  });
});

server.listen(3000, () => console.log('Proxy running at http://localhost:3000'));
