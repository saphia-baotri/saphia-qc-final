import fs from 'fs';
const html = fs.readFileSync('public/index.html', 'utf8');
const m = /var b64 = "([^"]+)"/.exec(html);
const code = Buffer.from(m[1], 'base64').toString('utf8');

const regex = /className:"([^"]*print[^"]*)"/g;
const found = new Set();
let match;
while ((match = regex.exec(code)) !== null) {
  found.add(match[1]);
}
console.log('Found print classes:');
console.log(Array.from(found));
