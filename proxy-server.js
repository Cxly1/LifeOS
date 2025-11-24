// LifeOS - CORS Proxy Server for Moodle
// Run with: node proxy-server.js

const http = require('http');
const https = require('https');
const url = require('url');

const PORT = 3001;

const server = http.createServer((req, res) => {
    // Enable CORS
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    
    // Handle preflight
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        res.end();
        return;
    }
    
    // Parse the request URL
    const parsedUrl = url.parse(req.url, true);
    
    // Health check
    if (parsedUrl.pathname === '/health') {
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ status: 'ok', message: 'Proxy server running' }));
        return;
    }
    
    // Proxy endpoint: /proxy?url=<encoded_url>
    if (parsedUrl.pathname === '/proxy') {
        const targetUrl = parsedUrl.query.url;
        
        if (!targetUrl) {
            res.writeHead(400, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ error: 'Missing url parameter' }));
            return;
        }

        // Collect POST body
        let body = '';
        req.on('data', chunk => {
            body += chunk.toString();
        });
        
        req.on('end', () => {
            const targetParsed = url.parse(targetUrl);
            const isHttps = targetParsed.protocol === 'https:';
            const httpModule = isHttps ? https : http;
            
            const options = {
                hostname: targetParsed.hostname,
                port: targetParsed.port || (isHttps ? 443 : 80),
                path: targetParsed.path,
                method: req.method,
                headers: {
                    'Content-Type': 'application/x-www-form-urlencoded',
                    'Content-Length': Buffer.byteLength(body),
                    'User-Agent': 'LifeOS-MoodleClient/1.0'
                }
            };
            
            console.log(`[PROXY] ${req.method} ${targetUrl}`);
            
            const proxyReq = httpModule.request(options, (proxyRes) => {
                let responseData = '';
                
                proxyRes.on('data', chunk => {
                    responseData += chunk;
                });
                
                proxyRes.on('end', () => {
                    res.writeHead(proxyRes.statusCode, {
                        'Content-Type': proxyRes.headers['content-type'] || 'application/json',
                        'Access-Control-Allow-Origin': '*'
                    });
                    res.end(responseData);
                });
            });
            
            proxyReq.on('error', (error) => {
                console.error('[PROXY ERROR]', error.message);
                res.writeHead(500, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ error: error.message }));
            });
            
            if (body) {
                proxyReq.write(body);
            }
            proxyReq.end();
        });
        
        return;
    }
    
    // Default response
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found. Use /proxy?url=<target_url>' }));
});

server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║     LifeOS CORS Proxy Server                          ║
║     Running on http://localhost:${PORT}                  ║
║                                                       ║
║     Use: /proxy?url=<encoded_url>                     ║
║     Health: /health                                   ║
╚═══════════════════════════════════════════════════════╝
    `);
});
