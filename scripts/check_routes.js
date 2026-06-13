const http = require('http');
const https = require('https');
const { URL } = require('url');

const BASE = 'http://localhost:3000';
const paths = ['/', '/login', '/register', '/opportunities', '/impact/leaderboard', '/volunteer/dashboard', '/ngo/dashboard', '/admin/dashboard'];

function fetchPath(path){
    return new Promise((resolve, reject) => {
        const url = new URL(path, BASE);
        const lib = url.protocol === 'https:' ? https : http;
        const req = lib.get(url.href, (res) => {
            let body='';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => resolve({ path, status: res.statusCode, body }));
        });
        req.on('error', reject);
        req.setTimeout(5000, () => { req.abort(); reject(new Error('timeout')); });
    });
}

(async () => {
    try {
        for (const p of paths) {
            const r = await fetchPath(p);
            console.log(`=> ${p} [${r.status}] - ${r.body.length} bytes`);
            console.log(r.body.slice(0,250).replace(/\n/g,' '));
            console.log('---');
        }

       
        const list = await fetchPath('/opportunities');
        const match = list.body.match(/href="\/opportunities\/(?:[0-9a-fA-F]{24}|[^"\/]+)"/);
        if (match) {
            const href = match[0].match(/href="([^"]+)"/)[1];
            console.log('Found opportunity link:', href);
            const opp = await fetchPath(href);
            console.log(`=> ${href} [${opp.status}] - ${opp.body.length} bytes`);
            console.log(opp.body.slice(0,300).replace(/\n/g,' '));
        } else {
            console.log('No opportunity link found on /opportunities');
        }

    } catch (err) {
        console.error('Error during checks:', err.message);
        process.exit(1);
    }
})();
