// 원본 shared-rules.json 의 "apps" 안에 dasi-sseudam 규칙만 추가해 새 파일을 만든다.
import fs from 'node:fs';
const APP = 'dasi-sseudam';
const DAY3 = 259200000; // 3일(ms): 이보다 오래된 수업방은 누구나(로그인 사용자) 정리 가능
const R = `root.child('apps/${APP}/rooms/'+$code)`;
const isTeacher = `auth.token.firebase.sign_in_provider === 'password'`;
const str = (max, min = 0) => ({ '.validate': `newData.isString() && newData.val().length >= ${min} && newData.val().length <= ${max}` });

const app = {
  teachers: {
    $uid: {
      '.read': 'auth != null && auth.uid === $uid',
      '.write': `auth != null && auth.uid === $uid && ${isTeacher}`,
      rooms: {
        $code: {
          '.validate': "$code.matches(/^[0-9]{6}$/) && newData.hasChildren(['title', 'createdAt'])",
          title: str(40, 1),
          createdAt: { '.validate': 'newData.isNumber()' },
          $other: { '.validate': false },
        },
      },
      lib: {
        $tid: {
          '.validate': "$tid.length <= 30 && newData.hasChildren(['title', 'body', 'createdAt'])",
          title: str(40, 1),
          body: str(6000, 1),
          revised: str(6000),
          topic: str(4),
          createdAt: { '.validate': 'newData.isNumber()' },
          $other: { '.validate': false },
        },
      },
      $other: { '.validate': false },
    },
  },
  sharedLib: {
    '.read': `auth != null && ${isTeacher}`,
    $tid: {
      '.write': `auth != null && ${isTeacher} && ((!data.exists() && newData.child('owner').val() === auth.uid) || (data.exists() && data.child('owner').val() === auth.uid))`,
      '.validate': "$tid.length <= 30 && newData.hasChildren(['owner', 'title', 'body', 'createdAt'])",
      owner: { '.validate': 'newData.isString() && newData.val() === auth.uid' },
      title: str(40, 1),
      body: str(6000, 1),
      revised: str(6000),
      topic: str(4),
      createdAt: { '.validate': 'newData.isNumber()' },
      $other: { '.validate': false },
    },
  },
  roomIndex: {
    '.indexOn': ['createdAt'],
    '.read': 'auth != null && query.orderByChild == \'createdAt\' && query.limitToFirst <= 20',
    $code: {
      '.write': `auth != null && ((!data.exists() && newData.child('owner').val() === auth.uid && ${isTeacher}) || (data.exists() && data.child('owner').val() === auth.uid) || (data.exists() && !newData.exists() && data.child('createdAt').val() < now - ${DAY3}))`,
      '.validate': "$code.matches(/^[0-9]{6}$/) && newData.hasChildren(['owner', 'createdAt'])",
      owner: { '.validate': 'newData.isString() && (!data.exists() || data.val() === newData.val())' },
      createdAt: { '.validate': 'newData.isNumber() && (data.exists() ? data.val() === newData.val() : newData.val() === now)' },
      $other: { '.validate': false },
    },
  },
  rooms: {
    $code: {
      '.write': `auth != null && $code.matches(/^[0-9]{6}$/) && ((!data.exists() && newData.child('meta/owner').val() === auth.uid && ${isTeacher}) || (data.exists() && data.child('meta/owner').val() === auth.uid) || (data.exists() && !newData.exists() && data.child('meta/createdAt').val() < now - ${DAY3}))`,
      '.validate': "newData.hasChildren(['meta', 'doc', 'control'])",
      meta: {
        '.read': 'auth != null',
        '.validate': "newData.hasChildren(['owner', 'createdAt', 'title'])",
        owner: { '.validate': 'newData.isString() && (!data.exists() || data.val() === newData.val())' },
        createdAt: { '.validate': 'newData.isNumber() && (data.exists() ? data.val() === newData.val() : newData.val() === now)' },
        title: str(40, 1),
        maxNo: { '.validate': 'newData.isNumber()' }, // 예전 방 호환용(새 방에는 쓰지 않음)
        $other: { '.validate': false },
      },
      doc: { '.read': 'auth != null', ...str(6000, 1) },
      revised: {
        '.read': "auth != null && (data.parent().child('control/showRevised').val() === true || data.parent().child('meta/owner').val() === auth.uid)",
        ...str(6000),
      },
      // 정답: 중심 문장 / 고칠 자리(방법·정답 문장 없음) / 정답 전체. 교사가 단추를 누를 때만 학생이 읽는다
      keyTopic: {
        '.read': "auth != null && (data.parent().child('control/ansTopic').val() === true || data.parent().child('meta/owner').val() === auth.uid)",
        ...str(4),
      },
      keyT: {
        '.read': "auth != null && (data.parent().child('control/ansFix').val() === true || data.parent().child('meta/owner').val() === auth.uid)",
        ...str(2000),
      },
      keyA: {
        '.read': "auth != null && (data.parent().child('control/showRevised').val() === true || data.parent().child('meta/owner').val() === auth.uid)",
        ...str(6000),
      },
      control: {
        '.read': 'auth != null',
        stage: { '.validate': 'newData.isNumber() && newData.val() >= 1 && newData.val() <= 3' },
        reveal: { '.validate': 'newData.isBoolean()' },
        showRevised: { '.validate': 'newData.isBoolean()' },
        ansTopic: { '.validate': 'newData.isBoolean()' },
        ansFix: { '.validate': 'newData.isBoolean()' },
        status: { '.validate': "newData.isString() && newData.val().matches(/^(open|closed)$/)" },
        sw: {
          running: { '.validate': 'newData.isBoolean()' },
          startAt: { '.validate': 'newData.isNumber()' },
          acc: { '.validate': 'newData.isNumber() && newData.val() >= 0' },
          $other: { '.validate': false },
        },
        $other: { '.validate': false },
      },
      summary: {
        '.read': "auth != null && (data.parent().child('control/reveal').val() === true || data.parent().child('meta/owner').val() === auth.uid)",
        ...str(4000),
      },
      // 이름 → 응답 id (같은 방에 같은 이름은 하나만). 학생은 읽을 수 없음(친구 이름 목록 비공개)
      names: {
        '.read': "auth != null && data.parent().child('meta/owner').val() === auth.uid",
        $name: {
          '.write': `auth != null && !data.exists() && ${R}.child('control/status').val() === 'open' && newData.isString() && newData.parent().parent().child('who/' + auth.uid).val() === newData.val()`,
          '.validate': "$name.length >= 1 && $name.length <= 10 && !$name.beginsWith(' ') && !$name.endsWith(' ') && newData.isString() && newData.val().length <= 24",
        },
      },
      // 학생 uid → 응답 id (한 기기 = 한 이름)
      who: {
        $uid: {
          '.read': 'auth != null && auth.uid === $uid',
          '.write': `auth != null && auth.uid === $uid && !data.exists() && ${R}.child('control/status').val() === 'open' && newData.isString() && newData.parent().parent().child('resp/' + newData.val() + '/uid').val() === auth.uid`,
          '.validate': 'newData.isString() && newData.val().length >= 1 && newData.val().length <= 24',
        },
      },
      resp: {
        '.read': "auth != null && data.parent().child('meta/owner').val() === auth.uid",
        $rid: {
          '.read': "auth != null && data.child('uid').val() === auth.uid",
          '.write': `auth != null && newData.exists() && ${R}.child('control/status').val() === 'open' && newData.parent().parent().child('who/' + auth.uid).val() === $rid && newData.parent().parent().child('names/' + newData.child('name').val()).val() === $rid && (!data.exists() || data.child('uid').val() === auth.uid)`,
          '.validate': "$rid.length <= 24 && newData.hasChildren(['uid', 'name', 'step', 'updatedAt'])",
          uid: { '.validate': 'newData.isString() && newData.val() === auth.uid' },
          name: { '.validate': 'newData.isString() && newData.val().length >= 1 && newData.val().length <= 10 && (!data.exists() || data.val() === newData.val())' },
          step: { '.validate': 'newData.isNumber() && newData.val() >= 1 && newData.val() <= 4' },
          sub: { '.validate': 'newData.isNumber() && newData.val() >= 0 && newData.val() <= 3' },
          topic: str(4),
          flags: str(160),
          fixes: str(2500),
          done: { '.validate': 'newData.isBoolean()' },
          updatedAt: { '.validate': 'newData.isNumber() && newData.val() <= now + 60000' },
          $other: { '.validate': false },
        },
      },
      $other: { '.validate': false },
    },
  },
  $other: { '.validate': false },
};

const src = JSON.parse(fs.readFileSync('rules/shared-rules.original.json', 'utf8'));
src.rules.apps[APP] = app;
fs.writeFileSync('rules/shared-rules.json', JSON.stringify(src, null, 2) + '\n');
console.log('rules/shared-rules.json 생성 완료');
