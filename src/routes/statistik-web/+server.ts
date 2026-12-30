import html from './index.html?raw';
export function GET() {
 return new Response(html, {headers:{'Content-Type':'text/html; charset=utf-8','Referrer-Policy':'no-referrer','X-Frame-Options':'SAMEORIGIN','X-Robots-Tag':'noindex'}});
}
