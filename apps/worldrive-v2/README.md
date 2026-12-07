# 떠나보자 세계일주 (worldrive)

3D 지구본으로 25곳의 나라·극지 과학기지를 여행하고, 우리 반 여행 계획표를 실시간으로 나누는 수업용 웹앱입니다.

- 교사 화면: 배포 주소 그대로 접속 (`https://worldrive-72c7e.web.app`)
- 학생 화면: 교사 화면의 **QR** 버튼을 찍어 접속 (`…/?s=1`) → 이름을 적고 탑승
- **반 분리**: 교사 화면을 여는 브라우저마다 고유한 "반 코드"가 자동으로 만들어지고, QR 주소에 그 코드가 들어갑니다. 여러 선생님이 같은 주소를 동시에 써도 학생 명단·계획표·얼리기·초기화가 반마다 따로 동작합니다.
  - 같은 컴퓨터·같은 브라우저로 다시 열면 같은 반이 이어집니다. 다른 기기에서 같은 반을 이어 쓰려면 주소 끝에 `?room=반코드` 를 붙입니다(반 코드는 QR 창에 표시).
- **새로고침**: 새로고침해도 보던 화면(나라·탭, 작성 중인 계획표 포함)이 유지됩니다.
- 연습용: 주소 끝에 `?demo` 를 붙이면 Firebase 없이 한 브라우저 안에서만 동작합니다.

## 1. Firebase 콘솔 설정 (처음 한 번)

1. <https://console.firebase.google.com> → **worldrive** 프로젝트 선택
2. 왼쪽 메뉴 **빌드 → Firestore Database → 데이터베이스 만들기**
   - 위치: `asia-northeast3 (서울)` 권장
   - 모드: **프로덕션 모드**로 시작 (규칙은 아래 3단계에서 자동으로 올라갑니다)
3. 왼쪽 메뉴 **빌드 → Hosting → 시작하기** (안내 화면은 "다음"만 눌러 넘겨도 됩니다)

4. 왼쪽 메뉴 **빌드 → Realtime Database → 데이터베이스 만들기** (얼리기 신호를 0.1~0.3초 안에 보내는 용도)
   - 위치: **싱가포르 (asia-southeast1)**
   - 모드: **잠금 모드**로 시작 (규칙은 배포할 때 자동으로 올라갑니다)
   - 다른 위치로 만들었다면 화면 위쪽에 보이는 주소(`https://…firebasedatabase.app` 또는 `https://…firebaseio.com`)를 `public/js/firebase-config.js` 의 `databaseURL` 에 넣어 주세요.

## 2. 내 컴퓨터 준비 (처음 한 번)

1. <https://nodejs.org> 에서 **LTS** 버전 설치
2. `cmd`(명령 프롬프트)를 열고:

```bash
npm install -g firebase-tools
```

```bash
firebase login
```

브라우저가 열리면 Firebase 프로젝트를 만든 구글 계정으로 로그인합니다.

## 3. 배포

압축을 푼 `worldrive` 폴더(이 파일이 있는 폴더)로 이동한 뒤 배포합니다.

```bash
cd C:\Users\내이름\Downloads\worldrive
```

```bash
firebase deploy
```

끝나면 `Hosting URL: https://worldrive-72c7e.web.app` 이 표시됩니다. 이 주소가 교사용 화면입니다.
내용을 고친 뒤에는 `firebase deploy` 만 다시 실행하면 됩니다.

> `firebase init` 은 실행하지 않아도 됩니다. `firebase.json`, `.firebaserc`, `firestore.rules` 가 이미 들어 있습니다.

## 폴더 구조

```
firebase.json / .firebaserc   Hosting·Firestore·Realtime Database 배포 설정
firestore.rules               Firestore 보안 규칙
database.rules.json           Realtime Database 보안 규칙 (얼리기 신호)
public/                       실제 사이트
  index.html, css/, js/
  js/data.js                  나라별 설명 글 (여기를 고치면 내용이 바뀝니다)
  js/firebase-config.js       Firebase 연결 정보
  img/c/<나라>/<항목>.jpg     사진
  credits.json                사진 출처·저작자·라이선스
tools/fetch-photos.mjs        사진 내려받기 도구 (data.js 에 항목을 추가했을 때만 사용)
```

## 알아 둘 점

- 로그인 없이 쓰는 수업용 구조라서, 주소를 아는 사람은 누구나 글을 쓰거나 지울 수 있습니다. 보안 규칙으로 글자 수·형식만 제한합니다. 수업이 끝나면 **초기화**로 데이터를 지워 주세요.
- 교사 화면과 학생 화면은 주소의 `?s=1` 로만 구분됩니다.
- 초기화하지 않고 끝낸 반의 자료는 Firestore 의 `rooms/<반 코드>` 아래에 남습니다. 가끔 Firebase 콘솔에서 `rooms` 컬렉션을 지워 정리해 주세요.
- 사진은 위키미디어 공용의 자유 이용 저작물이며, 시작 화면의 "사진 출처"와 사진 확대 화면에 저작자·라이선스가 표시됩니다. 지구 표면 이미지는 NASA Blue Marble 입니다.
