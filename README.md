# hyunchae.com

Portfolio site of Hyunchae Cheong — https://www.hyunchae.com

## Copyright / 저작권 / 著作権

© Hyunchae Cheong. All rights reserved.

- **EN** All images, videos, text and the design of this site belong to Hyunchae Cheong, unless otherwise noted. The files are public only so that the site can be hosted here; they are not licensed for reuse. Please ask before using any of them.
- **한** 이 사이트의 사진, 영상, 글, 디자인의 권리는 별도 표기가 없는 한 Hyunchae Cheong(정현채)에게 있습니다. 파일은 사이트 운영을 위해 공개되어 있을 뿐, 재사용을 허락하는 것이 아닙니다. 사용하려면 먼저 문의해 주세요.
- **日** 本サイトの写真・映像・文章・デザインの権利は、特記がない限りHyunchae Cheong（チョン・ヒョンチェ）に帰属します。ファイルはサイト運営のために公開しているもので、再利用を許諾するものではありません。ご利用の際は事前にお問い合わせください。

Rights in client works may also belong to the respective clients.
클라이언트 작업은 각 클라이언트의 권리에 따릅니다. / クライアントワークは各クライアントの権利に従います。

Contact: https://www.hyunchae.com/#contact

---

## 파일 구성 (관리용 메모)
- `index.html` : 페이지 내용. 대표 작품 `const P`, 작은 작품 `const A`, 상세 페이지가 있는 작은 작품 `const Q`
- `ko/`, `ja/` : 한국어·일본어 페이지. `tools/build.py`가 `index.html`과 `lang.js`로 만드니 직접 고치지 마세요
- `index.html`이나 `lang.js`를 고친 뒤에는 `python3 tools/build.py`를 실행 (검색용 제목·설명문도 이 파일 위쪽 `META`에서 수정)
- `sitemap.xml`, `robots.txt` : 검색엔진용 안내 파일
- `lang.js` : 한국어·일본어 번역. 영어 원문을 고치면 이 파일의 왼쪽 원문도 같이 고쳐 주세요
- `sketch.js` : 메인 이름 그래픽과 캐릭터(p5.js). 맨 위 `STYLE` 값으로 움직임을 조절
- `img/` 사진, `video/` 영상, `CNAME` 도메인(www.hyunchae.com)
- 문의 폼: Web3Forms (`index.html`의 `FORM_KEY`). 받는 메일 주소는 사이트에 들어가지 않음
- 방문 통계: Google Analytics (`G-S7MHQKXFMC`)
- Photo 섹션: 지금은 숨김. 다시 켜는 방법은 `index.html`의 주석 참고
