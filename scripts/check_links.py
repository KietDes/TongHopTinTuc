"""Kiểm tra mọi đường dẫn nguồn (src[].u) trong data/lessons/*.json.
- doi.org: hỏi máy chủ DOI, KHÔNG đi theo chuyển hướng. 301/302 = DOI có thật; 404 = DOI không tồn tại.
- Trang khác: tải thử. 404/410 hoặc tên miền không tồn tại = hỏng. 401/403/429 = trang có nhưng chặn máy (coi là còn sống).
Chạy:  python -I -B scripts/check_links.py          chỉ báo cáo
       python -I -B scripts/check_links.py --fix    xóa trường u của các đường dẫn hỏng (giữ nguyên phần trích dẫn chữ)."""
import json, os, sys, glob, socket, urllib.request, urllib.error, urllib.parse
from concurrent.futures import ThreadPoolExecutor

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Safari/537.36'
try: sys.stdout.reconfigure(encoding='utf-8')
except Exception: pass


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k): return None


def ask(url, follow=True, method='GET'):
    op = urllib.request.build_opener() if follow else urllib.request.build_opener(NoRedirect)
    req = urllib.request.Request(urllib.parse.quote(url, safe=':/?#[]@!$&\'()*+,;=%~'), method=method, headers={'User-Agent': UA, 'Accept': 'text/html,*/*', 'Accept-Language': 'vi,en;q=0.8'})
    try:
        with op.open(req, timeout=25) as r: return r.status
    except urllib.error.HTTPError as e: return e.code
    except urllib.error.URLError as e: return 'dns' if isinstance(e.reason, socket.gaierror) else 'net'
    except Exception: return 'net'


def check(url):
    host = urllib.parse.urlsplit(url).netloc.lower()
    for _ in range(2):
        st = ask(url, follow=False, method='HEAD') if host.endswith('doi.org') else ask(url)
        if st != 'net' and st not in (500, 502, 503, 504): break
    if host.endswith('doi.org'): return ('ok' if st in (301, 302, 303, 307, 308, 200) else 'dead' if st == 404 else 'unsure'), st
    if st in (404, 410, 'dns'): return 'dead', st
    if st == 200 or st in (401, 403, 405, 406, 429): return 'ok', st
    return 'unsure', st


def main():
    fix = '--fix' in sys.argv
    files = sorted(glob.glob(os.path.join(ROOT, 'data', 'lessons', '*.json')))
    docs = {f: json.load(open(f, encoding='utf-8')) for f in files}
    urls = sorted({s['u'] for d in docs.values() for L in d for s in L.get('src', []) if s.get('u')})
    with ThreadPoolExecutor(12) as ex: res = dict(zip(urls, ex.map(check, urls)))
    dead = {u for u, (k, _) in res.items() if k == 'dead'}
    for u, (k, st) in sorted(res.items(), key=lambda x: x[1][0]):
        if k != 'ok': print(f'{k:6} {st}  {u}')
    print(f'Tổng {len(urls)} đường dẫn: {sum(k == "ok" for k, _ in res.values())} tốt, {len(dead)} hỏng, {sum(k == "unsure" for k, _ in res.values())} chưa rõ.')
    if fix and dead:
        n = 0
        for f, d in docs.items():
            hit = False
            for L in d:
                for s in L.get('src', []):
                    if s.get('u') in dead: del s['u']; n += 1; hit = True
            if hit:
                with open(f, 'w', encoding='utf-8', newline='\n') as fh: json.dump(d, fh, ensure_ascii=False, indent=1); fh.write('\n')
        print(f'Đã bỏ {n} đường dẫn hỏng (phần trích dẫn chữ giữ nguyên).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
