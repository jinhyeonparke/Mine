# 우리반 뉴스 (articlass)

학급 신문 웹앱 — 공용 Firebase 프로젝트 `jinhyun-edu-apps` 의 전용 사이트 `jinhyun-articlass` 에 배포합니다.

## 폴더
| 경로 | 설명 |
|---|---|
| `public/` | **배포되는 파일** (이미 빌드되어 있어서 바로 배포 가능) |
| `public/firebase-config.js` | Firebase 설정 (키까지 이미 들어 있음) |
| `shared-rules.json` | 공용 보안 규칙 (기존 net-unfold 규칙 + articlass 규칙) |
| `firebase.json`, `.firebaserc` | 호스팅 대상(articlass → jinhyun-articlass) 설정. database 항목 없음 |
| `src/`, `tools/build.mjs`, `package.json` | 고칠 때만 필요한 원본 코드 |

## 배포
```
firebase target:apply hosting articlass jinhyun-articlass   (처음 한 번, .firebaserc 에 이미 들어 있음)
firebase deploy --only hosting:articlass
```

## 코드를 고친 뒤 다시 만들기 (선택)
```
npm install
node tools/build.mjs
```

## 데이터 위치 (Realtime Database)
모두 `apps/articlass/` 아래에만 저장합니다.
- `teachers/{교사uid}` : 닉네임, 반 이름, 반 코드
- `classes/{반코드}/meta` : 반 주인(교사), 반 이름, 국장 이름
- `classes/{반코드}/students/{메일아이디}` : 학생 이름, 역할(normal/reporter)
- `classes/{반코드}/members/{익명uid}` : 이 기기가 어떤 학생인지 연결
- `classes/{반코드}/days/{날짜}/{기사id}` : 기사 (날짜별로 나눠 저장 → 날짜별 정리 쉬움)
- `classes/{반코드}/likes|views|comments/{날짜}/{기사id}/...` : 좋아요·조회·댓글
  - 조회는 "학생 1명당 1칸"이라 아무리 많이 열어도 반 인원수 이상 늘지 않음
- `classes/{반코드}/dates/{날짜}` : 기사가 있는 날 목록
- `classes/{반코드}/my/{메일아이디}` : 내가 쓴 기사/댓글/좋아요 목록(작은 색인)
