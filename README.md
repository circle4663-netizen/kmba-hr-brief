# KMBA PEOPLE HR Issue Brief 아카이브

매일 받는 KMBA PEOPLE HR Issue Brief를 날짜·카테고리·주제별로 모아 보는 웹사이트입니다.
사이트: https://kmba-hr-brief.vercel.app · 관리자: https://kmba-hr-brief.vercel.app/admin.html

## 파일 구성

```
kmba-hr-brief/
├─ index.html        배포용 사이트 (달력·카테고리·주제·검색·롤링·10건씩 페이지·모바일)
├─ admin.html        관리자 페이지 (기사 원문 → AI 요약 → 정리 → 사이트 자동 반영)
├─ brief-core.js     공통 로직 (브리프 읽기, 카테고리·주제 자동 분류, AI 요청문)
├─ data.js           기사 데이터 — 관리자 페이지가 자동으로 고침. 손으로 올리지 마세요
├─ vercel.json       주소 설정 (첫 화면 미리보기 정보, AI 요약 시간 제한)
├─ package.json      미리보기 이미지 만드는 도구(@vercel/og) 설치 목록
├─ README.md         이 안내서
└─ api/
   ├─ home.js        첫 화면에 카톡 미리보기 정보(제목·설명·이미지) 넣기
   ├─ og.js          카톡 미리보기 이미지(1200×630) 자동 생성
   ├─ summarize.js   기사 원문 AI 요약 (Gemini 무료)
   └─ _brief.js      위 세 파일이 함께 쓰는 도우미
```

## 적용하기 (한 번만)

### 1. 파일 올리기
1. 내 컴퓨터에 `api` 폴더를 만들고 `home.js`, `og.js`, `summarize.js`, `_brief.js` 4개를 넣습니다.
2. https://github.com/circle4663-netizen/kmba-hr-brief/upload/main 을 엽니다.
3. `api` 폴더 **통째로**, 그리고 `index.html`, `admin.html`, `brief-core.js`, `vercel.json`, `package.json`, `README.md`를 끌어다 놓습니다.
   - **`data.js`는 올리지 마세요.** 관리자 페이지가 이미 최신으로 관리하고 있어서, 옛날 파일을 올리면 그동안 추가한 기사가 사라집니다.
4. 아래 목록에 `api/home.js`처럼 폴더 이름이 붙어 보이는지 확인하고 **Commit changes**.
5. 1~2분 뒤 Vercel이 자동으로 다시 배포합니다.

### 2. 미리보기 확인
- https://kmba-hr-brief.vercel.app/api/og 를 열어 크림슨 띠 + 기사 6개 이미지가 나오면 성공.
- 카톡에는 관리자 페이지 4단계의 **카톡 공유용 주소**(예: `…vercel.app/?d=1204`)를 보냅니다.
  주소에 날짜가 들어가서 카톡이 매번 새 미리보기를 만들고, 누르면 그날 브리프가 열립니다.

### 3. AI 요약 켜기 (Gemini 무료 키)
1. https://aistudio.google.com/apikey 에 구글 계정으로 로그인 → **Create API key** → 키 복사
   (결제 정보는 넣지 않습니다. 넣지 않으면 무료 등급으로만 쓰이고 요금이 나가지 않습니다.)
2. Vercel → `kmba-hr-brief` 프로젝트 → **Settings** → **Environment Variables**
   - Key: `GEMINI_API_KEY` / Value: 복사한 키 → **Save**
3. **Deployments** 탭 → 맨 위 배포 오른쪽 `⋯` → **Redeploy**
4. 관리자 페이지를 새로고침하면 **AI로 요약해서 브리프 만들기** 버튼이 켜집니다.

※ 무료 등급으로 보낸 내용은 구글 제품 개선에 쓰일 수 있습니다(공개 기사라 큰 문제는 없음).
※ 키는 채팅·메신저에 붙여 넣지 말고 Vercel에만 넣으세요.

## 매일 쓰기

1. 관리자 페이지 **1단계**에 오늘 기사 원문(또는 기사 링크만 한 줄씩)을 붙여 넣고 **AI로 요약해서 브리프 만들기**
   - AI 키가 없을 때는 **Claude에 붙여 넣을 요청문 복사** → Claude 채팅에 붙여 넣기 → 결과를 2단계에 붙여 넣기
2. **2단계**에 브리프가 들어가고 자동으로 정리됩니다. 카톡으로 보낼 브리프 글은 **브리프 텍스트 복사**로 복사
3. **3단계**에서 카테고리·주제를 확인하고 **사이트에 추가하기** → 약 1분 뒤 사이트 반영
4. **4단계**의 **카톡 공유용 주소**를 복사해서 카톡에 보내기

## 알아 두면 좋은 점
- 비용: GitHub·Vercel(Hobby)·Gemini 무료 등급 모두 무료입니다. .com 도메인만 원할 때 유료.
- 관리자 기능(사이트 반영, AI 요약)은 0단계에서 GitHub 토큰을 넣은 브라우저에서만 동작합니다.
- 잘못 올렸을 때는 GitHub 저장소 → Commits에서 이전 상태를 확인·되돌릴 수 있습니다.
- 자동 분류 규칙은 `brief-core.js`의 `CAT_RULES`(카테고리), `TOPIC_RULES`(주제 태그)에서 단어를 추가해 고칠 수 있습니다.
- 배포 다시
