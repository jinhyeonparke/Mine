# 🌳 진현쌤의 에듀테크 저장소

만든 앱(🚀 운영 중)과 만들 앱(🌱 만드는 중)을 카드로 모아 보여주는 사이트입니다.
**Firebase Hosting(사이트) + Firestore(앱 목록) + Authentication(관리자 로그인)** 으로 동작해요.

- 방문자: 카드 보기, 검색, 분류 필터, 링크 열기
- 관리자(진현쌤): 우측 상단 `관리자` → 구글 로그인 → 사이트에서 바로 앱 추가·편집·삭제 (코드 수정 없이!)

## 폴더 구조
```
jinhyeon-edutech/
├─ firebase.json          # 호스팅 설정 (캐시 설정 포함)
├─ firestore.rules        # 보안 규칙 (관리자만 쓰기)
├─ .firebaserc            # 프로젝트 ID
└─ public/
   ├─ index.html          # 화면 구조
   ├─ style.css           # 디자인 (맨 위 "기본 값"에서 색·글꼴을 바꿀 수 있어요)
   ├─ app.js              # 동작
   ├─ firebase-config.js  # Firebase 설정 · 관리자 이메일
   ├─ favicon.svg         # 브라우저 탭 아이콘
   ├─ robots.txt, sitemap.xml          # 검색엔진용
   ├─ google37e8ee67337140ba.html      # ⚠️ 구글 소유 확인 파일 — 지우지 마세요
   ├─ naver1d7ffaf31773c79af65f46be0ce81991.html  # ⚠️ 네이버 소유 확인 파일 — 지우지 마세요
   ├─ assets/hero.webp    # 대표 그림
   ├─ assets/og.jpg       # 카톡·SNS 공유 미리보기 그림
   ├─ assets/icon-192.png, apple-touch-icon.png   # 홈 화면 아이콘
   └─ vendor/qrcode.js    # QR 코드 생성 도구
```

## 배포 방법 (처음 한 번, 약 10분)

1. **Firebase 프로젝트 만들기** – https://console.firebase.google.com → 프로젝트 추가 (예: `jinhyeon-edutech`)
2. **Firestore 켜기** – 빌드 → Firestore Database → 데이터베이스 만들기 → 위치 `asia-northeast3 (서울)` → 프로덕션 모드
3. **구글 로그인 켜기** – 빌드 → Authentication → 시작하기 → 로그인 방법 → Google 사용 설정
4. **웹 앱 등록** – 프로젝트 설정(⚙️) → 내 앱 → `</>` 웹 → 나오는 `firebaseConfig` 값을
   `public/firebase-config.js` 에 붙여넣기
5. **관리자 이메일 바꾸기** – 아래 두 곳의 `YOUR_EMAIL@gmail.com` 을 진현쌤 구글 계정으로
   - `public/firebase-config.js` 의 `OWNER_EMAIL`
   - `firestore.rules`
6. `.firebaserc` 의 `YOUR_PROJECT_ID` 를 실제 프로젝트 ID로 바꾸기
7. **배포** (컴퓨터에 Node.js 필요)
   ```bash
   npm install -g firebase-tools
   firebase login
   firebase deploy
   ```
   → `https://프로젝트ID.web.app` 주소로 사이트가 열립니다.

> 배포 후 Authentication → 설정 → **승인된 도메인**에 `프로젝트ID.web.app` 이 있는지 확인하세요(보통 자동 등록).

## 앱 등록하기
사이트에서 `관리자` → 로그인 → 카드의 `편집` 또는 `＋ 새 앱 추가`.
`(예시)` 카드는 미리보기 모드에서만 보이고, 실제 사이트에는 나오지 않아요.

| 항목 | 설명 |
|---|---|
| 상태 | 🚀 운영 중 / 🌱 만드는 중 (만드는 중이면 진행률 막대 표시) |
| 한 줄 소개 | 카드에 보이는 짧은 설명 |
| 자세한 설명 | 카드를 누르면 나오는 상세 설명 |
| 분류 | 위쪽 필터 칩으로 자동 생성 (예: 수업도구, 평가, 학급운영, AI) |
| 대상 학년 | 1~2 · 3~4 · 5~6학년 버튼 중 여러 개 선택 가능. 고른 학년마다 메인의 학년 버튼에 나와요 (셋 다 = 전 학년) |
| 정렬 순서 | 숫자가 작을수록 앞에 |

## 미리보기 모드
`firebase-config.js` 가 비어 있으면 Firebase 없이도 열리고, 편집 내용은 그 브라우저에만 저장됩니다.

## 후기·문의 게시판
- 메인의 `💬 후기·문의` 탭(또는 상단 숫자 배지)에서 열려요. 주소 끝에 `#board`를 붙이면 바로 열립니다.
- 누구나 로그인 없이 글을 쓸 수 있고, **수정은 불가 · 삭제는 관리자만** 가능해요.
- 이름·소속·내용은 공개, **이메일은 관리자만** 볼 수 있어요(Firestore `postContacts` 컬렉션에 따로 저장).
- 관리자로 로그인하면 글마다 이메일(클릭 시 메일 쓰기)과 삭제 버튼이 보여요.

## 조회수
- 카드의 `📖 자세히 보기`, `QR`, `열기` 중 하나를 누르면 1회로 셉니다.
- 같은 브라우저에서는 하루에 앱당 1번만, 관리자로 로그인한 상태에서는 세지 않아요.
- Firestore `views` 컬렉션에 저장되며, 보안 규칙상 1씩 올리기만 가능합니다.

## 고친 뒤 다시 올리기
```bash
firebase deploy
```
- 방문자는 새로고침(Ctrl+F5) 없이 항상 최신 화면을 받아요. (`firebase.json`의 `no-cache` 설정)
- 디자인·기능을 고쳐 배포할 때는 `index.html` 안의 `style.css?v=날짜`, `app.js?v=날짜` 두 곳의 날짜를 새 날짜로 바꿔 주세요.
  그러면 사이트를 켜 둔 채 쓰던 사람에게 "사이트가 새로 업데이트됐어요 [새로고침]" 알림이 떠요.
- 앱 추가·편집, 후기 삭제는 사이트에서 바로 하면 되고 배포가 필요 없어요.

## 공지 팝업
- 관리자로 로그인하면 오른쪽 위에 `공지 팝업` 버튼이 생겨요.
- 내용을 적고 "사이트를 열 때마다 공지 팝업 보여주기"를 켠 뒤 저장하면, 방문자가 사이트를 열 때마다 `공지` 창이 떠요.
- 제목은 '공지'로 고정, 줄바꿈 그대로, https:// 주소는 누를 수 있는 링크가 돼요. `미리보기`로 먼저 확인할 수 있어요.
- 끄고 싶으면 스위치를 끄고 저장하면 돼요. (Firestore `settings/notice` 문서에 저장, 보안 규칙상 관리자만 수정 가능)
