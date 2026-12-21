# hyunchae.com

p5.js로 만든 포트폴리오 사이트입니다. 빌드 과정 없이 파일을 그대로 올리면 됩니다.

- `index.html` : 대표 작품 `const P`, 작은 작품 `const A`, 그중 상세 페이지가 있는 것 `const Q`
- `lang.js` : 한국어·일본어 번역. 영어 원문을 고치면 이 파일의 왼쪽 원문도 같이 고쳐 주세요
- `sketch.js` : p5.js 캐릭터와 움직이는 이름. 맨 위 `STYLE` 값으로 색, 굵기, 잉크 농도(`tones`), 마우스 반응(`hover`), 시선(`gaze`), 커지는 정도(`grow`), 번지는 정도(`bleed`), 하트(`heart`)을 조절
- `img/` : 이미지

고해상도 이미지와 PORT 영상은 지금 쓰는 Wix의 파일을 불러옵니다. Wix를 해지하기 전에 원본을 `img` 폴더에
같은 이름으로 넣고, `index.html`의 `BIG` 목록에서 그 줄을 지워 주세요.
Contact 양식은 아직 실제로 전송되지 않습니다. 공개 전에 폼 서비스를 연결하세요.

## 문의 폼 (Contact)
- 메일은 Web3Forms(https://web3forms.com)로 보내요. 받는 메일 주소는 사이트 어디에도 들어가지 않아요.
- web3forms.com에서 받을 주소를 입력하면 Access Key가 메일로 와요.
- `index.html`에서 `const FORM_KEY='';` 를 찾아 따옴표 안에 키를 넣으면 바로 작동해요. 이 키는 공개돼도 괜찮은 키예요.
- 무료 플랜은 한 달 250건까지예요.
