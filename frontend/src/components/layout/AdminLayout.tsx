/** 관리자 틀 — 왼쪽 메뉴(미처리 신고 수 배지) + 본문. 로그인 안 했으면 로그인 화면으로 */
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router';
import { DOC_LINKS, ADMIN_MENU, SITE } from '@/config/site';
import { useAuthStore } from '@/stores/useAuthStore';
import { useAdminStore } from '@/stores/useAdminStore';
import { useAnswerStore, useAppInquiries } from '@/stores/useSupportStore';
import { useAppBridge } from '@/api/appBridge';
import { Toast } from '@/components/ui/Toast';
import { Icon } from '@/components/ui/Icon';

export default function AdminLayout() {
  const adminName = useAuthStore((s) => s.adminName);
  const logout = useAuthStore((s) => s.logout);
  const pending = useAdminStore((s) => s.reports.filter((r) => r.status === 'PENDING').length);
  const answers = useAnswerStore((s) => s.answers);
  const waitingQs = useAppInquiries().filter((q) => !answers[q.id]).length;
  const navigate = useNavigate();
  useAppBridge();

  if (!adminName) return <Navigate to="/admin/login" replace />;

  return (
    <div className="mt-admin">
      <aside className="mt-admin__side">
        <div className="mt-brand">
          <span className="mt-logo"><Icon name="heart" /></span>
          <div>{SITE.name}<small>관리자 페이지</small></div>
        </div>
        {ADMIN_MENU.map((m) => (
          <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => `mt-admin__nav${isActive ? ' is-active' : ''}`}>
            <Icon name={m.icon} className="mt-admin__ic" />
            {m.label}
            {m.badge === 'reports' && pending > 0 && <span className="mt-admin__count" aria-label={`미처리 ${pending}건`}>{pending}</span>}
            {m.badge === 'inquiries' && waitingQs > 0 && <span className="mt-admin__count" aria-label={`답변 대기 ${waitingQs}건`}>{waitingQs}</span>}
          </NavLink>
        ))}
        <div className="mt-admin__spacer" />
        {DOC_LINKS.map((d) => <a key={d.href} href={d.href} target="_blank" rel="noreferrer" className="mt-admin__nav"><Icon name={d.icon} className="mt-admin__ic" />{d.label} ↗</a>)}
        <NavLink to="/" className="mt-admin__nav"><Icon name="phone" className="mt-admin__ic" />시연 홈</NavLink>
        <div className="mt-admin__me">
          <span className="mt-who"><Icon name="user" />{adminName}</span>
          <button className="mt-btn mt-btn--ghost mt-btn--sm" onClick={() => { logout(); navigate('/admin/login'); }}>로그아웃</button>
        </div>
      </aside>
      <main className="mt-admin__main">
        <Outlet />
      </main>
      <Toast />
    </div>
  );
}
