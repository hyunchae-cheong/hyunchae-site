#!/usr/bin/env python3
"""index.html(영어 원본)과 lang.js로 /ko/, /ja/ 페이지와 sitemap.xml을 만듭니다.
index.html이나 lang.js를 고친 뒤 저장소 폴더에서 실행: python3 tools/build.py   (playwright 필요)
ko/index.html, ja/index.html은 직접 고치지 마세요. 다시 실행하면 덮어씁니다."""
import json, re, html, datetime, threading, functools, http.server, pathlib
from playwright.sync_api import sync_playwright
ROOT = pathlib.Path(__file__).resolve().parent.parent
B = 'https://www.hyunchae.com'
PATH = {'en': '/', 'ko': '/ko/', 'ja': '/ja/'}
META = {
 'en': ('Hyunchae Cheong | Designer, Researcher, Educator',
        'Hyunchae Cheong is a designer, researcher, and educator based in Japan. She teaches visual communication and design at Nagano University, and her research focuses on social design and social innovation.', 'en_US'),
 'ko': ('정현채 | 디자이너, 연구자, 교육자',
        '정현채는 일본에서 활동하는 디자이너이자 연구자, 교육자입니다. 나가노대학에서 비주얼 커뮤니케이션과 디자인을 가르치며 소셜디자인과 사회혁신을 연구합니다.', 'ko_KR'),
 'ja': ('チョン・ヒョンチェ | デザイナー、研究者、教育者',
        'チョン・ヒョンチェは、日本を拠点に活動するデザイナー、研究者、教育者です。長野大学でビジュアルコミュニケーションとデザインを教え、ソーシャルデザインを研究しています。', 'ja_JP'),
}
JOB = {'en': ['Designer', 'Researcher', 'Junior Associate Professor'], 'ko': ['디자이너', '연구자', '교육자'], 'ja': ['デザイナー', '研究者', '専任講師']}
UNI = {'en': ('Nagano University', 'Tama Art University'), 'ko': ('나가노대학', '다마미술대학'), 'ja': ('長野大学', '多摩美術大学')}
NAME = {'en': 'Hyunchae Cheong', 'ko': '정현채', 'ja': 'チョン・ヒョンチェ'}
ALL = ['Hyunchae Cheong', '정현채', 'チョン・ヒョンチェ']

def head(l):
    t, d, loc = META[l]; e = html.escape; u = B + PATH[l]
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebSite', '@id': B + '/#website', 'url': B + '/', 'name': 'Hyunchae Cheong', 'alternateName': 'hyunchae.com', 'inLanguage': ['en', 'ko', 'ja']},
        {'@type': 'ProfilePage', '@id': u + '#page', 'url': u, 'name': t, 'inLanguage': l, 'isPartOf': {'@id': B + '/#website'}, 'mainEntity': {'@id': B + '/#person'}},
        {'@type': 'Person', '@id': B + '/#person', 'name': NAME[l], 'alternateName': [n for n in ALL if n != NAME[l]], 'url': B + '/', 'image': B + '/img/me.jpg',
         'description': d, 'jobTitle': JOB[l],
         'affiliation': {'@type': 'CollegeOrUniversity', 'name': UNI[l][0], 'url': 'https://www.nagano.ac.jp/'},
         'alumniOf': {'@type': 'CollegeOrUniversity', 'name': UNI[l][1], 'url': 'https://www.tamabi.ac.jp/'},
         'sameAs': ['https://researchmap.jp/hyunchae', 'https://www.linkedin.com/in/hyunchae-c-059a81133']}]}
    L = [f'<title>{e(t)}</title>', f'<meta name="description" content="{e(d)}">', f'<link rel="canonical" href="{u}">']
    L += [f'<link rel="alternate" hreflang="{k}" href="{B}{p}">' for k, p in PATH.items()] + [f'<link rel="alternate" hreflang="x-default" href="{B}/">']
    L += ['<meta property="og:type" content="website">', f'<meta property="og:site_name" content="{NAME[l]}">', f'<meta property="og:title" content="{e(t)}">',
          f'<meta property="og:description" content="{e(d)}">', f'<meta property="og:url" content="{u}">', f'<meta property="og:locale" content="{loc}">',
          f'<meta property="og:image" content="{B}/img/og.jpg">', '<meta name="twitter:card" content="summary_large_image">',
          '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>']
    return '\n'.join(L)

def put_head(s, l):
    s, n = re.subn(r'(<!-- SEO:START[^>]*-->).*?(<!-- SEO:END -->)', lambda m: f'{m[1]}\n{head(l)}\n{m[2]}', s, flags=re.S)
    assert n == 1; return s

# 화면에 그려진 결과에서, 글자 떨림용 조각을 걷어낸 깨끗한 글만 가져옵니다
GRAB = '''()=>{const o={};for(const id of ['work','wall','work-h','edu','shows','list']){const c=document.getElementById(id).cloneNode(true);
c.querySelectorAll('.w').forEach(e=>{e.textContent=e.querySelector('.sr').textContent;e.classList.remove('w');e.removeAttribute('data-o');if(!e.className)e.removeAttribute('class')});
c.querySelectorAll('.mark').forEach(e=>e.innerHTML='');o[id]=c.innerHTML}return o}'''

def main():
    f = ROOT / 'index.html'; src = put_head(f.read_text('utf-8'), 'en'); f.write_text(src, 'utf-8')
    H = functools.partial(type('H', (http.server.SimpleHTTPRequestHandler,), {'log_message': lambda *a: None}), directory=str(ROOT))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), H); threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as pw:
        br = pw.chromium.launch()
        for l in ('ko', 'ja'):
            s = put_head(src, l).replace('<html lang="en">', f'<html lang="{l}">', 1)
            out = ROOT / l / 'index.html'; out.parent.mkdir(exist_ok=True); out.write_text(s, 'utf-8')
            pg = br.new_page(); pg.route('**/*', lambda r: r.continue_() if '127.0.0.1' in r.request.url else r.abort())
            pg.goto(f'http://127.0.0.1:{srv.server_port}/{l}/', wait_until='domcontentloaded'); pg.wait_for_timeout(500)
            got = pg.evaluate(GRAB); T, bio = pg.evaluate("[window.T,window.H.bio]"); pg.close()
            i = ('ko', 'ja').index(l); body = s.index('<main id="site">'); cut = s.index('<script src="/lang.js">')
            h, m, t = s[:body], s[body:cut], s[cut:]
            for en, v in T.items():   # 고정된 글
                m = m.replace(f'>{en}<', f'>{v[i]}<')
            m = re.sub(r'(<p data-h="bio">).*?(</p>)', lambda x: x[1] + bio[i] + x[2], m, flags=re.S)
            for k, v in got.items():  # 목록
                m, n = re.subn(rf'(<(\w+)[^>]*\bid="{k}"[^>]*>)(</\2>)', lambda x: x[1] + v + x[3], m); assert n == 1, k
            out.write_text(h + m + t, 'utf-8')
        br.close()
    srv.shutdown()
    day = datetime.date.today().isoformat()
    alt = ''.join(f'<xhtml:link rel="alternate" hreflang="{k}" href="{B}{p}"/>' for k, p in [*PATH.items(), ('x-default', '/')])
    (ROOT / 'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n'
        + ''.join(f'<url><loc>{B}{p}</loc><lastmod>{day}</lastmod>{alt}</url>\n' for p in PATH.values()) + '</urlset>\n', 'utf-8')
    (ROOT / 'robots.txt').write_text(f'User-agent: *\nAllow: /\n\nSitemap: {B}/sitemap.xml\n')
if __name__ == '__main__': main()
