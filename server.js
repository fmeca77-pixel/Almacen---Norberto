const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'datos.json');
const HTML_FILE = path.join(__dirname, 'index.html');

if (!fs.existsSync(DB_FILE)) {
  fs.writeFileSync(DB_FILE, JSON.stringify([]), 'utf8');
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const server = http.createServer((req, res) => {
  if (req.method === 'OPTIONS') { res.writeHead(204, CORS); res.end(); return; }

  if (req.method === 'GET' && (req.url === '/' || req.url === '/index.html')) {
    try {
      const html = fs.readFileSync(HTML_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', ...CORS });
      res.end(html);
    } catch(e) { res.writeHead(500, CORS); res.end('Error'); }
    return;
  }

  if (req.method === 'GET' && req.url === '/api/piezas') {
    try {
      const data = fs.readFileSync(DB_FILE, 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...CORS });
      res.end(data);
    } catch(e) { res.writeHead(500, CORS); res.end('[]'); }
    return;
  }

  if (req.method === 'POST' && req.url === '/api/piezas') {
    let body = '';
    req.on('data', c => body += c);
    req.on('end', () => {
      try {
        const nueva = JSON.parse(body);
        const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
        const maxId = data.length > 0 ? Math.max(...data.map(p => p.id)) : 0;
        nueva.id = maxId + 1;
        nueva.fecha_alta = new Date().toLocaleDateString('es-ES');
        data.unshift(nueva);
        fs.writeFileSync(DB_FILE, JSON.stringify(data), 'utf8');
        res.writeHead(201, { 'Content-Type': 'application/json; charset=utf-8', ...CORS });
        res.end(JSON.stringify(nueva));
      } catch(e) { res.writeHead(400, CORS); res.end('{}'); }
    });
    return;
  }

  if (req.method === 'DELETE' && req.url.startsWith('/api/piezas/')) {
    try {
      const id = parseInt(req.url.split('/').pop());
      let data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      data = data.filter(p => p.id !== id);
      fs.writeFileSync(DB_FILE, JSON.stringify(data), 'utf8');
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...CORS });
      res.end('{"ok":true}');
    } catch(e) { res.writeHead(500, CORS); res.end('{}'); }
    return;
  }

  if (req.method === 'GET' && req.url === '/api/exportar') {
    try {
      const data = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      const bom = '\uFEFF';
      const cab = 'ID;Referencia;Descripcion;Marca;Ubicacion;Unidades;Fecha alta\n';
      const filas = data.map(p =>
        `${p.id};"${p.referencia}";"${p.descripcion}";"${p.marca||''}";"${p.ubicacion}";${p.unidades};"${p.fecha_alta||''}"`
      ).join('\n');
      res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': 'attachment; filename="almacen.csv"', ...CORS });
      res.end(bom + cab + filas);
    } catch(e) { res.writeHead(500, CORS); res.end(''); }
    return;
  }

  res.writeHead(404, CORS); res.end('Not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Servidor iniciado en puerto ${PORT}`);
});
