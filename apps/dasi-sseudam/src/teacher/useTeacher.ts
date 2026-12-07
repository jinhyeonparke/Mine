import { useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { auth, isTeacher } from '../firebase';

/** 이메일/비밀번호로 로그인한 교사만 돌려준다. undefined = 확인 중 */
export function useTeacher(): User | null | undefined {
  const [u, setU] = useState<User | null | undefined>(undefined);
  useEffect(() => onAuthStateChanged(auth, (x) => setU(isTeacher(x) ? x : null)), []);
  return u;
}
