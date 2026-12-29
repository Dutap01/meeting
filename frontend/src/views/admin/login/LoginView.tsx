/** 관리자 로그인 — 임시 계정 admin / 1234 (예시 전용) */
import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { SITE } from '@/config/site';
import { useAuthStore } from '@/stores/useAuthStore';
import { Icon } from '@/components/ui/Icon';

export default function LoginView() {
  const { adminName, login } = useAuthStore();
  const navigate = useNavigate();
  const [id, setId] = useState('');
  const [pw, setPw] = useState('');
  const [err, setErr] = useState('');

  if (adminName) return <Navigate to="/admin" replace />;

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (login(id.trim(), pw)) navigate('/admin');
    else setErr('아이디 또는 비밀번호가 맞지 않아요.');
  };

  return (
    <div className="mt-login">
      <div className="mt-card">
        <div className="mt-brand">
          <span className="mt-logo"><Icon name="heart" /></span>
          <div>{SITE.name}<small>관리자 페이지</small></div>
        </div>
        <h1>운영자 로그인</h1>
        <p className="mt-sub">회원 · 매칭 · 신고를 관리해요.</p>
        <form onSubmit={submit}>
          <input className="mt-input" placeholder="아이디" value={id} onChange={(e) => setId(e.target.value)} autoFocus aria-label="아이디" />
          <input className="mt-input" type="password" placeholder="비밀번호" value={pw} onChange={(e) => setPw(e.target.value)} aria-label="비밀번호" />
          {err && <p className="mt-login__err" role="alert">{err}</p>}
          <button className="mt-btn mt-btn--primary">로그인</button>
        </form>
        <div className="mt-login__hint">프로토타입 임시 계정 — <b>admin / 1234</b><br />실제 서비스에서는 쓰지 않아요.</div>
      </div>
    </div>
  );
}
