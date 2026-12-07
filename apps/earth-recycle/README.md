# 지구를 지켜라 [재활용] — 설치·배포 안내

만든이: 과학교육과 jxxngus@gmail.com
Firebase 프로젝트: `recyclinic-for-earth`

배포가 끝나면 쓰는 주소
- 교사용(프로젝터에 띄우는 노트북): **https://recyclinic-for-earth.web.app**
- 학생용(태블릿): **https://recyclinic-for-earth.web.app/student.html**. 교사 화면의 QR코드가 이 주소로 연결돼요.

> Firebase 설정값(`firebaseConfig`)은 이미 `public/js/firebase-config.js`에, 프로젝트 이름은 `.firebaserc`에 넣어 두었어요. 따로 고칠 필요 없어요.

---

## 전체 순서 한눈에 보기

| 단계 | 어디서 | 할 일 | 처음 한 번만? |
|---|---|---|---|
| 1 | Firebase 콘솔 | Firestore 데이터베이스 만들기 | ✅ |
| 2 | Firebase 콘솔 | (확인만) 로그인(Authentication)은 설정하지 않아요 | ✅ |
| 3 | 내 컴퓨터 | Node.js 설치 | ✅ |
| 4 | cmd | Firebase CLI 설치, 로그인 | ✅ |
| 5 | cmd | 배포(`firebase deploy`) | 고칠 때마다 |
| 6 | 브라우저 | 교사·학생 화면 확인 | |

---

## 1단계. Firestore 데이터베이스 만들기 (Firebase 콘솔)

학생 이름, 결과, 게임 상태(열림/마감)를 실시간으로 주고받는 저장소예요.

1. https://console.firebase.google.com 에 접속해서 **recyclinic-for-earth** 프로젝트를 눌러요.
2. 왼쪽 메뉴에서 **빌드(Build) → Firestore Database**를 눌러요.
   (메뉴가 안 보이면 왼쪽 맨 아래 **모든 제품** 또는 **제품 카테고리 → 빌드**를 펼쳐요.)
3. **데이터베이스 만들기(Create database)** 버튼을 눌러요.
4. 버전(Edition)을 물어보면 **Standard 버전**을 골라요.
5. **데이터베이스 ID**는 `(default)` 그대로 두어요. ⚠️ 이름을 바꾸면 앱이 데이터베이스를 찾지 못해요.
6. **위치(Location)**는 **`asia-northeast3 (Seoul)`**을 골라요. ⚠️ 위치는 나중에 바꿀 수 없어요.
7. 보안 규칙은 **프로덕션 모드로 시작(Start in production mode)**을 골라요.
   (테스트 모드도 되지만 30일 뒤 자동으로 막혀요. 어차피 5단계에서 우리 규칙으로 덮어써요.)
8. **만들기(Create)**를 누르고 1~2분 기다려요.

### 보안 규칙 확인 (배포 뒤 확인만)

5단계의 `firebase deploy`가 `firestore.rules` 파일을 자동으로 올려요. 배포가 끝나면 **Firestore Database → 규칙(Rules)** 탭에 아래 내용이 들어 있는지 확인해 보세요.

```
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // 반(교실)마다 방 코드(대문자·숫자 5자리)로 따로 저장해요
    function validRoom(roomId) {
      return roomId.matches('^[A-Z0-9]{5}$');
    }
    // 그 반 게임이 열려 있을 때만 학생 기록을 받아요 (마감 뒤 늦게 도착한 답은 거절)
    function roomOpen(roomId) {
      return get(/databases/$(database)/documents/earthGame/$(roomId)).data.status == 'open';
    }

    // 반별 게임 상태 (교사가 열기·마감·초기화)
    match /earthGame/{roomId} {
      allow read, write: if validRoom(roomId);
    }
    // 반별 참여 학생 · 결과 · 문항별 풀이 기록
    match /earthGame/{roomId}/{col}/{id} {
      allow read: if validRoom(roomId) && col in ['players', 'results', 'stats'];
      allow create, update: if validRoom(roomId) && col in ['players', 'results', 'stats'] && roomOpen(roomId);
      allow delete: if validRoom(roomId) && col in ['players', 'results', 'stats'];   // 전체 초기화
    }
    // 그 밖의 데이터는 모두 차단
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

> 직접 붙여 넣어도 돼요. 규칙 탭에 위 내용을 붙여 넣고 **게시(Publish)**를 누르면 돼요.
> 이 규칙은 게임 데이터(`earthGame`)만 열어 두고 나머지는 모두 막아요. 학생 로그인 없이 바로 참여할 수 있게 하려고 이렇게 했어요.
> 또 게임이 **열려 있을 때만** 학생의 답·결과를 받아서, 마감 뒤 늦게 도착한 기록은 거절해요.

---

## 2단계. 로그인(Authentication)은 설정하지 않아요

학생은 **이름만 입력하고** 바로 참여하는 방식이라 Google 로그인, 이메일 로그인 같은 **Authentication 설정이 필요 없어요.** Authentication 메뉴는 그대로 두세요.

그 밖에도 Storage, Realtime Database, Analytics, Functions는 **쓰지 않아요.** 요금제는 무료 **Spark** 요금제 그대로 두면 돼요(카드 등록 필요 없어요).

> Hosting은 콘솔에서 "시작하기"를 누르지 않아도 돼요. 5단계에서 cmd로 배포하면 자동으로 켜져요.

---

## 3단계. Node.js 설치 (내 컴퓨터, 처음 한 번)

1. https://nodejs.org 에 접속해서 **LTS** 버전을 내려받아 설치해요. 설치 중 옵션은 모두 기본값으로 **Next**를 누르면 돼요.
2. 설치가 끝나면 **cmd를 새로 열어요.**
   - 시작 버튼을 누르고 `cmd`를 입력한 뒤 **명령 프롬프트**를 열어요.
   - ⚠️ PowerShell 말고 **명령 프롬프트(cmd)**를 쓰세요. PowerShell에서는 `firebase` 명령이 보안 정책 때문에 막힐 수 있어요.
3. 설치가 됐는지 확인해요. 버전 숫자(예: `v22.x.x`)가 나오면 성공이에요.

```bat
node -v
```

---

## 4단계. Firebase CLI 설치, 로그인 (cmd, 처음 한 번)

### 4-1. Firebase CLI 설치

```bat
npm install -g firebase-tools
```

1~2분 걸려요. 끝나면 확인해 보세요. 버전 숫자가 나오면 성공이에요.

```bat
firebase --version
```

### 4-2. Firebase 로그인

```bat
firebase login
```

- `Enable Gemini in Firebase features?`처럼 물어보면 `n`을 입력하고 Enter를 눌러요.
- `Allow Firebase to collect CLI and Emulator Suite usage...?`가 나오면 `n`을 입력하고 Enter를 눌러요(`Y`도 상관없어요).
- 브라우저가 열리면 **Firebase 프로젝트를 만든 Google 계정**으로 로그인하고 **허용**을 눌러요.
- cmd에 `Success! Logged in as ...`가 나오면 성공이에요.

---

## 5단계. 배포하기 (cmd)

### 5-1. 압축 풀기

받은 `earth-recycle.zip`을 풀어요. 예를 들어 **`C:\earth-recycle`** 폴더에 풀면 그 안에 `firebase.json`, `.firebaserc`, `public` 폴더가 보여야 해요.
(`C:\earth-recycle\earth-recycle\...`처럼 폴더가 두 번 겹치면 아래 `cd` 경로도 그에 맞게 바꿔 주세요.)

### 5-2. 폴더로 이동

```bat
cd /d C:\earth-recycle
```

맞는 폴더에 들어왔는지 확인해요. 목록에 `firebase.json`과 `public`이 보여야 해요.

```bat
dir
```

### 5-3. 배포

```bat
firebase deploy
```

- 웹사이트(Hosting)와 Firestore 보안 규칙이 한 번에 올라가요.
- 마지막에 이렇게 나오면 성공이에요.
  ```
  ✔  Deploy complete!
  Hosting URL: https://recyclinic-for-earth.web.app
  ```

### 나중에 문제나 디자인을 고쳤을 때

파일을 고친 뒤 cmd에서 아래 두 명령을 다시 실행하면 돼요.

```bat
cd /d C:\earth-recycle
```

```bat
firebase deploy
```

### 자주 나오는 오류

| 오류 메시지 | 해결 방법 |
|---|---|
| `'firebase'은(는) 내부 또는 외부 명령...이 아닙니다` | cmd를 껐다가 다시 열어요. 그래도 안 되면 4-1을 다시 해요. |
| `...firebase.ps1 파일을 로드할 수 없습니다` | PowerShell을 쓰고 있어요. **명령 프롬프트(cmd)**로 다시 해요. |
| `Not in a Firebase app directory` | `cd` 경로가 틀렸어요. `dir`을 쳤을 때 `firebase.json`이 보이는 폴더로 이동해요. |
| `Cloud Firestore API has not been used` / `database (default) does not exist` | 1단계(Firestore 만들기)를 먼저 해요. 만든 뒤 1~2분 기다렸다가 다시 배포해요. |
| `Failed to authenticate` / `403` | `firebase logout` 후 `firebase login`으로 **프로젝트를 만든 계정**으로 다시 로그인해요. |
| 교사 첫 화면 오른쪽 위에 **"Firestore 연결 오류"**가 떠요 | Firestore 데이터베이스가 만들어졌는지, 규칙이 게시됐는지 확인해요. |
| 교사 첫 화면 오른쪽 위에 **"로컬 체험 모드"**가 떠요 | Firebase 서버에 연결하지 못한 상태예요. 학교 인터넷이 `gstatic.com`을 막고 있지 않은지 확인해요. |

---

## 6단계. 수업 전에 확인하기

1. 노트북에서 https://recyclinic-for-earth.web.app 을 열어요. **F11**을 누르면 전체 화면이 돼요.
2. **게임 스타트** → 이야기 → 아픈 지구 → 규칙 → **게임 시작**을 누르면 QR코드가 나와요.
3. 태블릿 카메라로 QR을 찍어 이름을 넣으면, 교사 화면에 이름이 바로 떠야 해요.
4. 태블릿으로 한 판을 끝까지 해 보고, "지구를 구했어"나 "지켜냈어" 엔딩에서 **결과 제출하기**를 눌러요.
5. 교사 화면에서 **다음 페이지 → 최종 결과 마감**을 누르면 **가장 많이 틀린 문제 1·2위**가 나오고, **다음 페이지**를 누르면 명단과 폭죽이 나와요.
6. 마지막 엔딩 화면 오른쪽 위 **전체 초기화**를 누르면 테스트 기록이 지워지고 첫 화면으로 돌아가요. 이제 수업 준비 끝!

## 화면 비율

- **교사 화면**은 노트북·프로젝터 가로 화면(16:9, 16:10)에 맞췄어요. 4:3 화면에서도 확인했어요.
- **학생 화면**은 태블릿 가로 화면(4:3, 16:10)에 맞췄어요. 왼쪽에 온도계, 오른쪽에 문제와 2×2 보기가 나와요. 태블릿을 세로로 들면 보기가 한 줄에 하나씩 나와요. 노트북으로 접속해도 똑같이 보여요.

## 게임 규칙 (학생)

- 시작 온도 20℃, 총 14문제. 보기 4개(A~D)는 풀 때마다 순서가 섞여요.
- 정답이면 −1℃, 오답이면 +2℃. 답을 고를 때마다 정답과 해설이 나와요.
- **25℃ 이상**: 지구 폭발 → 다시 해보기
- **10℃ 이하**: 남은 문제와 상관없이 바로 "지구를 구했어!" → 결과 제출하기
- 14문제를 다 풀고 **15℃ 이하**: "그래도 이 정도면..? 지구를 지켜냈어!" → 결과 제출하기 + 다시 풀어보기
- 14문제를 다 풀고 **15℃ 초과**: "날 구하기 위해 더 노력해줘…" → 다시 풀어보기
- 모든 엔딩에 "♻️ 실생활에서도 꼭 재활용을 해보아요!"가 나와요.

## 고치고 싶을 때

- 문제, 보기, 해설: `public/js/questions.js` (`correct` = 정답, `wrong` = 오답 3개, `tip` = 해설)
- 온도 숫자(시작 온도, 정답/오답 변화, 엔딩 기준): 같은 파일 아래쪽 `RULES`
- 고친 뒤에는 5단계의 `firebase deploy`를 다시 실행해요.

## 폴더 구성

```
earth-recycle/
├─ .firebaserc            프로젝트 이름(recyclinic-for-earth)
├─ firebase.json          배포 설정
├─ firestore.rules        Firestore 보안 규칙
└─ public/
   ├─ index.html          교사용 화면
   ├─ student.html        학생용 화면
   ├─ css/  js/           디자인, 게임 코드, Firebase 설정, QR 라이브러리
```

## 참고

- 저장하는 정보는 학생이 입력한 이름(닉네임)과 최종 온도뿐이에요. 실명 대신 닉네임을 써도 돼요.
- 수업이 끝나면 **전체 초기화**로 데이터를 지워 주세요.
- 웹 앱의 `apiKey`는 원래 공개되는 값이라 코드에 들어 있어도 괜찮아요. 데이터 보호는 보안 규칙이 맡아요.

## 진행 중 화면의 타이머

- 오른쪽 동그란 타이머에서 **＋(분)**은 1분씩, **＋(15초)**는 15초씩 시간을 더해요. **－**로 줄일 수도 있어요.
- **▶ 시작 / ⏸ 일시정지 / ↺ 초기화** 버튼이 있어요. 타이머가 돌아가는 중에도 시간을 더할 수 있어요.
- 00:00이 되면 숫자가 빨갛게 깜빡이기만 해요. 소리는 나지 않고, 게임도 마감되지 않아요. 마감은 **최종 결과 마감** 버튼으로만 해요.

## 가장 많이 틀린 문제

- 학생들이 답을 고를 때마다 문항별로 틀린 횟수가 기록돼요(다시 풀기에서 틀린 것도 포함).
- **최종 결과 마감**을 누르면 가장 많이 틀린 문제 1·2위가 나와요. 틀린 횟수가 같으면 앞 번호 문제가 먼저 나와요.
- **정답 확인하기**를 누르면 정답과 해설이 나와요. 학생들에게 먼저 물어본 뒤 눌러 보세요.
- **전체 초기화**를 누르면 이 기록도 함께 지워져요.

## 여러 반이 동시에 수업하기 (방 코드)

- 교사 화면을 처음 열면 **우리 반 방 코드**(대문자·숫자 5자리, 예: K7P2Q)가 자동으로 만들어져요. 첫 화면 왼쪽 아래와 QR 화면에 크게 보여요.
- QR코드에 방 코드가 들어 있어서, 학생은 찍기만 하면 **우리 반 방**으로 들어가요.
- 반마다 참여 명단, 많이 틀린 문제, 결과, 마감, 전체 초기화가 **완전히 따로** 동작해요. 다른 반 선생님이 마감하거나 초기화해도 우리 반에는 영향이 없어요.
- 방 코드는 그 컴퓨터에 저장돼서 다음 수업에도 같은 코드가 나와요. 수업 전에 **전체 초기화**만 누르면 돼요.
- 코드를 바꾸고 싶으면 첫 화면의 **새 코드** 버튼을 눌러요.
- 학생이 QR 없이 주소(`.../student.html`)로 들어오면 방 코드를 입력하는 화면이 나와요.
- 한 컴퓨터에서 두 반을 따로 열고 싶으면 주소 끝에 `?room=코드`를 붙여 열면 돼요. 예: `.../index.html?room=ABCDE`
