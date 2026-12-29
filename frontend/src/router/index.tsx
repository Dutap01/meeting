/** 라우터 — 화면은 lazy 로 나눠 불러온다 */
import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { createBrowserRouter } from 'react-router';

/** 한 파일의 default 화면을 lazy 로 */
const page = (load: () => Promise<{ default: ComponentType }>): LazyExoticComponent<ComponentType> => lazy(load);

const DemoHome = page(() => import('@/views/demo/DemoHome'));
const AdminLayout = page(() => import('@/components/layout/AdminLayout'));
const Login = page(() => import('@/views/admin/login/LoginView'));
const Dashboard = page(() => import('@/views/admin/dashboard/DashboardView'));
const Members = page(() => import('@/views/admin/members/MemberListView'));
const MemberDetail = page(() => import('@/views/admin/members/MemberDetailView'));
const Matches = page(() => import('@/views/admin/matches/MatchListView'));
const Reports = page(() => import('@/views/admin/reports/ReportListView'));
const ReportDetail = page(() => import('@/views/admin/reports/ReportDetailView'));
const Settings = page(() => import('@/views/admin/settings/SettingsView'));
const Filter = page(() => import('@/views/admin/filter/FilterView'));
const Pricing = page(() => import('@/views/admin/pricing/PricingView'));
const Events = page(() => import('@/views/admin/events/EventsView'));
const Notices = page(() => import('@/views/admin/support/NoticesView'));
const Inquiries = page(() => import('@/views/admin/support/InquiriesView'));

const s = (C: LazyExoticComponent<ComponentType>) => (
  <Suspense fallback={<div className="mt-empty">불러오는 중…</div>}>
    <C />
  </Suspense>
);

export const router = createBrowserRouter([
  { path: '/', element: s(DemoHome) },
  { path: '/admin/login', element: s(Login) },
  {
    path: '/admin',
    element: s(AdminLayout),
    children: [
      { index: true, element: s(Dashboard) },
      { path: 'members', element: s(Members) },
      { path: 'members/:id', element: s(MemberDetail) },
      { path: 'matches', element: s(Matches) },
      { path: 'reports', element: s(Reports) },
      { path: 'reports/:id', element: s(ReportDetail) },
      { path: 'events', element: s(Events) },
      { path: 'notices', element: s(Notices) },
      { path: 'inquiries', element: s(Inquiries) },
      { path: 'pricing', element: s(Pricing) },
      { path: 'filter', element: s(Filter) },
      { path: 'settings', element: s(Settings) },
    ],
  },
  { path: '*', element: <div className="mt-empty">없는 페이지예요. <a href="/">처음으로</a></div> },
]);
