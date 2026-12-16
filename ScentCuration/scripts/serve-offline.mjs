import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const scentDir = path.resolve(__dirname, '..');
const rootDir = path.resolve(scentDir, '..');
const logDir = path.join(scentDir, 'logs');
const logJsonPath = path.join(logDir, 'test-logs.json');
const logCsvPath = path.join(logDir, 'test-logs.csv');
const printConfigPath = path.join(logDir, 'print-config.json');
const rawHelperPs1 = path.join(__dirname, 'send-raw-printer.ps1');
const defaultPrinterName = process.env.SCENT_PRINTER_NAME || 'CPP-1000 Series';
const port = Number(process.argv[2]) || 4180;

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.json': 'application/json; charset=utf-8',
  '.ttf': 'font/ttf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

function readDiskLogs() {
  try {
    if (!fs.existsSync(logJsonPath)) return [];
    const parsed = JSON.parse(fs.readFileSync(logJsonPath, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeDiskLogs(list) {
  fs.mkdirSync(logDir, { recursive: true });
  fs.writeFileSync(logJsonPath, JSON.stringify(list, null, 2), 'utf8');
  const header = '날짜,시간,유형코드,향이름,출력여부,기록ID';
  const rows = list.map((item) => {
    const cells = [
      item.date || '',
      item.time || '',
      item.typeCode || '',
      item.perfumeName || '',
      item.printed ? '출력완료' : '미출력',
      item.id || '',
    ];
    return cells.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',');
  });
  fs.writeFileSync(logCsvPath, '\uFEFF' + [header, ...rows].join('\r\n') + '\r\n', 'utf8');
}

function buildEscPosRaster(width, height, packedBitmap, feedLines = 4) {
  const bytesPerRow = Math.ceil(width / 8);
  const chunks = [];
  // ESC @ (Initialize printer)
  chunks.push(Buffer.from([0x1b, 0x40]));
  // Center alignment: ESC a 1
  chunks.push(Buffer.from([0x1b, 0x61, 0x01]));

  // Send in vertical strips of 256 rows so printer RAM never overflows
  const stripRows = 256;
  for (let y = 0; y < height; y += stripRows) {
    const h = Math.min(stripRows, height - y);
    const header = Buffer.from([
      0x1d, 0x76, 0x30, 0x00, // GS v 0 m=0 (normal 1:1 203-DPI dot)
      bytesPerRow & 0xff, (bytesPerRow >> 8) & 0xff,
      h & 0xff, (h >> 8) & 0xff,
    ]);
    const start = y * bytesPerRow;
    const end = start + h * bytesPerRow;
    chunks.push(header, packedBitmap.subarray(start, end));
  }

  // Feed paper past cutter blade: ESC d n
  const safeFeed = Math.max(0, Math.min(12, Math.round(feedLines)));
  chunks.push(Buffer.from([0x1b, 0x64, safeFeed]));
  // Full cut: GS V 65 0 (0x1D 0x56 0x41 0x00)
  chunks.push(Buffer.from([0x1d, 0x56, 0x41, 0x00]));
  return Buffer.concat(chunks);
}

function sendRawToWindowsPrinter(printerName, rawBuf, baudRate = 19200) {
  return new Promise((resolve, reject) => {
    const tmpFile = path.join(os.tmpdir(), `scent-escpos-${Date.now()}-${Math.random().toString(36).slice(2, 7)}.bin`);
    fs.writeFileSync(tmpFile, rawBuf);
    execFile(
      'powershell.exe',
      [
        '-NoProfile',
        '-ExecutionPolicy',
        'Bypass',
        '-File',
        rawHelperPs1,
        '-PrinterName',
        printerName,
        '-FilePath',
        tmpFile,
        '-BaudRate',
        String(baudRate || 19200),
      ],
      { timeout: 20000 },
      (err, stdout, stderr) => {
        try { fs.unlinkSync(tmpFile); } catch {}
        if (err) {
          reject(new Error((stderr || stdout || err.message).trim()));
          return;
        }
        resolve(stdout.trim());
      },
    );
  });
}

function listWindowsPrintersAndPorts() {
  return new Promise((resolve) => {
    const ps = [
      '$printers = @(Get-Printer -ErrorAction SilentlyContinue | ForEach-Object { @{ name = $_.Name; port = $_.PortName } })',
      '$coms = @([System.IO.Ports.SerialPort]::GetPortNames() | Sort-Object)',
      '@{ printers = $printers; comPorts = $coms } | ConvertTo-Json -Depth 4 -Compress',
    ].join('; ');
    execFile('powershell.exe', ['-NoProfile', '-Command', ps], { timeout: 8000 }, (err, stdout) => {
      if (err || !stdout) {
        resolve({ printers: [], comPorts: [], defaultPrinter: defaultPrinterName });
        return;
      }
      try {
        const parsed = JSON.parse(stdout.trim());
        resolve({
          printers: Array.isArray(parsed.printers) ? parsed.printers : parsed.printers ? [parsed.printers] : [],
          comPorts: Array.isArray(parsed.comPorts) ? parsed.comPorts : parsed.comPorts ? [parsed.comPorts] : [],
          defaultPrinter: defaultPrinterName,
        });
      } catch {
        resolve({ printers: [], comPorts: [], defaultPrinter: defaultPrinterName });
      }
    });
  });
}

function readSavedPrintConfig() {
  try {
    if (fs.existsSync(printConfigPath)) {
      return JSON.parse(fs.readFileSync(printConfigPath, 'utf8'));
    }
  } catch {}
  return null;
}

function readJsonBody(req, maxBytes = 4 * 1024 * 1024) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch (e) {
        reject(e);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  const cleanUrl = decodeURIComponent((req.url || '/').split('?')[0]);

  // List available Windows printers & COM ports for Admin port selector
  if (cleanUrl === '/api/printers' && req.method === 'GET') {
    const info = await listWindowsPrintersAndPorts();
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(info));
    return;
  }

  // Direct 1:1 ESC/POS RAW thermal printing endpoint
  if (cleanUrl === '/api/print-raw' && req.method === 'POST') {
    try {
      const payload = await readJsonBody(req);
      const savedCfg = readSavedPrintConfig();
      const printerName = String(
        payload.printerName || (savedCfg && savedCfg.printerTarget) || defaultPrinterName,
      ).trim();
      const baudRate = Number(payload.baudRate || (savedCfg && savedCfg.baudRate) || 19200);
      let rawEscPos;
      if (payload.rawEscPosBase64) {
        // Pre-encoded ESC/POS bytes from @point-of-sale/receipt-printer-encoder
        rawEscPos = Buffer.from(String(payload.rawEscPosBase64), 'base64');
      } else {
        const width = Number(payload.width);
        const height = Number(payload.height);
        const bitsBase64 = String(payload.bitsBase64 || '');
        const feedLines = payload.feedLines !== undefined ? Number(payload.feedLines) : 4;
        if (!width || !height || !bitsBase64) {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(JSON.stringify({ ok: false, error: 'Missing rawEscPosBase64 or width/height/bitsBase64' }));
          return;
        }
        const packed = Buffer.from(bitsBase64, 'base64');
        rawEscPos = buildEscPosRaster(width, height, packed, feedLines);
      }
      await sendRawToWindowsPrinter(printerName, rawEscPos, baudRate);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true, bytes: rawEscPos.length, printer: printerName, baudRate }));
    } catch (err) {
      console.error('[print-raw error]', err.message);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: false, error: err.message }));
    }
    return;
  }

  // Local persistent print-config API shared between Admin and Kiosk
  if (cleanUrl === '/api/print-config') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      try {
        if (fs.existsSync(printConfigPath)) {
          res.end(fs.readFileSync(printConfigPath, 'utf8'));
          return;
        }
      } catch {}
      res.end('null');
      return;
    }
    if (req.method === 'POST') {
      try {
        const parsed = await readJsonBody(req);
        fs.mkdirSync(logDir, { recursive: true });
        fs.writeFileSync(printConfigPath, JSON.stringify(parsed, null, 2), 'utf8');
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return;
    }
  }

  // Local persistent log API for offline exhibition mode
  if (cleanUrl === '/api/logs') {
    if (req.method === 'GET') {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify(readDiskLogs()));
      return;
    }
    if (req.method === 'POST') {
      try {
        const payload = await readJsonBody(req);
        if (payload && payload.id) {
          const list = readDiskLogs();
          const existing = list.find((x) => x.id === payload.id);
          if (existing) {
            Object.assign(existing, payload);
          } else {
            list.push(payload);
          }
          writeDiskLogs(list);
        }
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: true }));
      } catch (err) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, error: err.message }));
      }
      return;
    }
    if (req.method === 'DELETE') {
      writeDiskLogs([]);
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ ok: true }));
      return;
    }
  }

  let filePath = path.join(rootDir, cleanUrl === '/' ? 'index.html' : cleanUrl);
  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!filePath.startsWith(rootDir) || !fs.existsSync(filePath)) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': mime[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    process.exit(0);
  }
  console.error(err);
  process.exit(1);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Offline ScentCuration server running at http://127.0.0.1:${port}/ScentCuration/`);
});
