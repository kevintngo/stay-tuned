"""Opt-in single-file LAN server. All game assets are inside index.html."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import ipaddress
import secrets
import subprocess
import sys
import segno

ROOT = Path(__file__).resolve().parent.parent
PAGE = (ROOT / 'index.html').read_bytes()
PATH = '/' + secrets.token_urlsafe(12)
NETWORKS = [ipaddress.ip_network(b) for b in ('192.168.0.0/16','10.0.0.0/8','172.16.0.0/12')]

def address():
    if '--test' in sys.argv:
        return '127.0.0.1'
    for dev in ('en0','en1','en2','en3'):
        result = subprocess.run(['/usr/sbin/ipconfig','getifaddr',dev],
                                capture_output=True, text=True)
        if result.returncode:
            continue
        ip = ipaddress.ip_address(result.stdout.strip())
        if any(ip in net for net in NETWORKS):
            return str(ip)
    sys.exit('Connect this Mac and your phone to the same private Wi-Fi network, then reopen this launcher.')

class Game(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path != PATH:
            self.send_error(404)
            return
        self.send_response(200)
        self.send_header('Content-Type', 'text/html; charset=utf-8')
        self.send_header('Content-Length', str(len(PAGE)))
        self.send_header('Referrer-Policy', 'no-referrer')
        self.send_header('X-Content-Type-Options', 'nosniff')
        self.send_header('Cache-Control', 'no-store')
        self.end_headers()
        self.wfile.write(PAGE)
    def log_message(self, *_):
        pass

if __name__ == '__main__':
    host=address()
    try:
        server=ThreadingHTTPServer((host,8718),Game)
    except OSError:
        server=ThreadingHTTPServer((host,0),Game)
    with server:
        url='http://'+host+':'+str(server.server_port)+PATH
        print('Stay Tuned  /  Scan with your phone on the same private Wi-Fi.')
        print(url,flush=True)
        matrix=list(segno.make_qr(url,error='m').matrix_iter(border=4))
        # Each terminal glyph is two modules tall.
        for k in range(0,len(matrix),2):
            row=matrix[k]
            below=matrix[k+1] if k+1<len(matrix) else [0]*len(row)
            print('\033[30;107m'+''.join(' ▄▀█'[2*a+b] for a,b in zip(row,below))+'\033[0m')
        print('Anyone with this link on your network can load the game.\nPress Control-C to stop sharing.',flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            print('Stopped.')
