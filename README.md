# KMBA PEOPLE HR Issue Brief 아카이브

매일 받는 KMBA PEOPLE HR Issue Brief를 날짜·카테고리·주제별로 모아 보는 정적 웹사이트입니다.

## 파일 구성

| 파일 | 역할 |
|---|---|
| `index.html` | 배포용 사이트 (달력·카테고리·주제·검색·롤링 뉴스) |
| `admin.html` | 관리자 페이지 (브리프 원문 붙여넣기 → 자동 정리 → `data.js` 내려받기) |
| `brief-core.js` | 공통 로직 (원문 파싱, 카테고리·주제 자동 분류 규칙) |
| `data.js` | 기사 데이터. 매일 이 파일만 바꿔 올리면 됩니다 |

## 처음 한 번: 배포하기

1. **GitHub**: github.com에 로그인 → 오른쪽 위 `+` → `New repository`
   - 이름 예: `kmba-hr-brief`, Public 또는 Private 아무거나 → `Create repository`
   - `uploading an existing file` 링크 → 이 폴더의 파일 4개(README 포함 5개)를 끌어다 놓기 → `Commit changes`
2. **Vercel**: vercel.com → `Continue with GitHub`로 로그인 → `Add New…` → `Project`
   - 방금 만든 저장소 옆 `Import` → 설정은 건드리지 말고 `Deploy`
   - 1분 안에 `kmba-hr-brief.vercel.app` 같은 주소가 생깁니다
3. **.com 주소 (선택)**: 도메인을 산 뒤 Vercel 프로젝트 → `Settings` → `Domains` → 도메인 입력 → 안내에 나오는 DNS 값을 도메인 구입처에 입력

## 매일: 브리프 올리기

1. `https://(내 주소)/admin.html` 열기
2. 받은 브리프를 통째로 붙여 넣고 `정리하기`
3. 자동으로 붙은 카테고리·주제를 확인하고, 틀린 것만 고친 뒤 `작업본에 추가하기`
4. (선택) `작업본으로 사이트 미리보기`로 확인
5. `data.js 내려받기`
6. GitHub 저장소 → `Add file` → `Upload files` → 내려받은 `data.js` 올리기 → `Commit changes`
7. Vercel이 자동으로 다시 배포합니다 (약 1분)

## 알아 두면 좋은 점

- 관리자 페이지는 **내 브라우저 안에서만** 작업본을 저장합니다. 다른 사람이 admin.html에 들어와도 사이트 내용은 바뀌지 않습니다. 실제 반영은 GitHub에 `data.js`를 올릴 때만 일어납니다.
- 다른 컴퓨터에서 작업할 때는 관리자 페이지가 사이트에 올라간 `data.js`에서 시작합니다. 반영 전 작업본을 옮기려면 `data.js 내려받기` → 다른 컴퓨터에서 `다른 data.js 불러오기`를 쓰세요.
- 자동 분류 규칙은 `brief-core.js`의 `CAT_RULES`(카테고리)와 `TOPIC_RULES`(주제 태그)에 있습니다. 단어를 추가하면 다음 정리부터 반영됩니다.
- 검색엔진 노출을 막고 싶으면 `index.html`의 `<head>`에 `<meta name="robots" content="noindex">`를 추가하세요. (admin.html에는 이미 들어 있습니다.)
