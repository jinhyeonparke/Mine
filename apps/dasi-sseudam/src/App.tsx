import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useNavigate, useSearchParams } from 'react-router-dom';
import { AUTHOR } from './ui/common';
import { USE_EMU } from './firebase';
import Student from './student/Student';
import { PenLine } from 'lucide-react';
import './fonts/fonts.css';

const TeacherHome = lazy(() => import('./teacher/TeacherHome'));
const NewRoom = lazy(() => import('./teacher/NewRoom'));
const Room = lazy(() => import('./teacher/Room'));

function Start() {
  const nav = useNavigate();
  const [sp] = useSearchParams();
  const c = sp.get('c');
  if (c) return <Navigate to={`/s?c=${c}`} replace />;
  return (
    <div className="start">
      <div className="author">{AUTHOR}</div>
      {USE_EMU && <div className="emu-badge">에뮬레이터 모드</div>}
      <main className="start-main">
        <div className="logo" aria-hidden="true"><PenLine size={56} strokeWidth={1.6} /></div>
        <h1>다시쓰담!</h1>
        <p className="tagline">글의 모든 문장이 주제로 모이도록<br />다시 쓰고, 쓰담쓰담 다듬어요.</p>
        <div className="start-buttons">
          <button className="btn primary huge" onClick={() => nav('/s')}>학생으로 들어가기</button>
          <button className="btn huge" onClick={() => nav('/t')}>선생님으로 들어가기</button>
        </div>
        <p className="muted small">5학년 국어 · 글 전체의 통일성을 점검하며 고쳐 쓰기</p>
      </main>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Suspense fallback={<p className="pad">불러오는 중이에요…</p>}>
        <Routes>
          <Route path="/" element={<Start />} />
          <Route path="/s" element={<Student />} />
          <Route path="/t" element={<TeacherHome />} />
          <Route path="/t/new" element={<NewRoom />} />
          <Route path="/t/room/:code" element={<Room />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
