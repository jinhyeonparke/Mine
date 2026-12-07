# 🌳 진현쌤의 에듀테크 저장소

초등 수업에서 바로 쓰려고 직접 만든 웹앱 모음입니다.
2022 개정 교육과정 성취기준에 맞춰 만들었고, 모두 Google Firebase(Hosting, Firestore, Realtime Database)로 동작합니다.

학교 현장을 생각해서 이런 점을 신경 썼어요.

- 와이파이가 약한 교실에서도 버틸 수 있도록 가볍게 만들기
- 학생들이 조작에 서툴러도 헷갈리지 않는 큰 버튼과 단순한 화면
- 여러 선생님이 동시에 써도 반별로 데이터가 섞이지 않는 구조

앱 소개와 바로가기는 허브 사이트에서 볼 수 있어요: https://edutech-mouseyear.web.app

## 앱 목록

| 폴더 | 앱 이름 | 과목 | 한 줄 소개 |
|---|---|---|---|
| [`apps/jinhyeon-edutech`](apps/jinhyeon-edutech) | 진현쌤의 에듀테크 저장소 | 허브 | 모든 앱을 카드와 QR로 모아 보여 주는 사이트, 후기 게시판 |
| [`apps/articlass`](apps/articlass) | 우리반 뉴스 | 국어, 창체 | 학급 신문을 함께 만드는 웹앱 |
| [`apps/dasi-sseudam`](apps/dasi-sseudam) | 다시쓰담! | 국어 5학년 | 글 전체의 통일성을 점검하며 고쳐 쓰는 실시간 수업 앱 |
| [`apps/cube-unfold`](apps/cube-unfold) | 정육면체를 전개하자! | 수학 5~6학년 | 픽셀 블록의 모서리를 잘라 정육면체 전개도 만들기 |
| [`apps/net-unfold`](apps/net-unfold) | 전개도를 전개해보자~ | 수학 5~6학년 | 주사위, 텐트 같은 실생활 물건으로 전개도 만들기 |
| [`apps/class-app`](apps/class-app) | 조선시대 신분 뽑기 | 사회 5학년 | 조선의 신분제를 체험하는 신분 뽑기 |
| [`apps/history-game`](apps/history-game) | 조선시대 인생극장 | 사회 5학년 | 신분에 따라 달라지는 삶을 선택하며 체험하는 게임 |
| [`apps/worldrive-v2`](apps/worldrive-v2) | 떠나보자 세계일주 | 사회 | 3D 지구본으로 여러 나라와 극지 과학기지를 여행하고 반 여행 계획표 나누기 |
| [`apps/earth-recycle`](apps/earth-recycle) | 지구를 지켜라 [재활용] | 과학, 환경 | 분리배출과 재활용을 배우는 수업 앱 |
| [`apps/trash-journey`](apps/trash-journey) | 쓰레기의 여행 | 과학, 환경 | 버린 쓰레기가 어디로 가는지 따라가 보기 |
| [`apps/nutcracker-stage`](apps/nutcracker-stage) | 호두까기 인형 선 그림 음악 무대 | 음악 3학년 | 태블릿에 그린 선이 「러시아 춤」, 「꽃의 왈츠」 느낌으로 연주됨 |

각 앱 폴더의 `README.md`에 설치와 배포 방법이 있어요.

## 내 Firebase에 직접 올려 쓰기

1. [Firebase 콘솔](https://console.firebase.google.com)에서 새 프로젝트를 만들어요.
2. 앱 폴더의 `.firebaserc`에 적힌 프로젝트 ID를 내 프로젝트 ID로 바꾸고, `firebase-config.js`(또는 `config.js`)의 설정값도 내 프로젝트 값으로 바꿔요.
3. `firebase deploy`로 배포해요.

> 코드에 들어 있는 Firebase 웹 설정값(apiKey 등)은 브라우저에 공개되도록 만들어진 값이라 비밀번호가 아니에요. 데이터 보호는 각 앱의 보안 규칙(`firestore.rules`, `database.rules.json`)이 맡아요.

## 함께 만들기

버그 제보, 기능 제안, 수업 후기 모두 환영해요. [Issues](../../issues)에 남기거나 Pull Request를 보내 주세요.

## 라이선스

[MIT License](LICENSE). 수업에 자유롭게 쓰고, 고치고, 나눠 주세요.
