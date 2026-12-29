/** 운영 설정 — 매칭 값 · 관심사 목록 · 예시 데이터 초기화 */
import { useState } from 'react';
import { Link } from 'react-router';
import type { MatchSettings } from '@shared/types';
import { AUTO_BAN_REPORTS } from '@shared/constants';
import { useAdminStore } from '@/stores/useAdminStore';
import { useToast } from '@/components/ui/Toast';

const FIELDS: { key: keyof MatchSettings; label: string; unit: string; help: string }[] = [
  { key: 'maxDistanceKm', label: '근처 매칭 기본 거리', unit: 'km', help: '후보를 찾는 기본 반경' },
  { key: 'autoExpandKm', label: '자동 확장 최대 거리', unit: 'km', help: '근처에 사람이 없을 때 넓히는 한계' },
  { key: 'randomAcceptSec', label: '랜덤 수락 제한 시간', unit: '초', help: '둘 다 수락해야 대화 시작' },
  { key: 'ageMin', label: '가입 최소 나이', unit: '세', help: '만 19세 미만 가입 불가' },
  { key: 'autoBanReports', label: '자동 영구 정지 — 위반 확인 신고 수', unit: '건', help: '관리자가 위반으로 처리한 신고가 이만큼 되면 바로 영구 정지 (접수만 된 신고 · 반려는 안 셈 · 같은 신고자는 1건 · 0 = 끔)' },
];

export default function SettingsView() {
  const { settings, updateSettings, interests, addInterest, removeInterest, reset } = useAdminStore();
  const toast = useToast((s) => s.show);
  const [draft, setDraft] = useState(settings);
  const [label, setLabel] = useState('');

  return (
    <>
      <div className="mt-page-head">
        <div><h1>운영 설정</h1><p>매칭 규칙 값과 관심사 목록을 바꿔요. 무료 사용량 · 충전 가격은 <Link to="/admin/pricing">요금 설정</Link>에서.</p></div>
      </div>
      <div className="mt-grid mt-grid--2">
        <div className="mt-card mt-section">
          <div className="mt-section__title"><h2>매칭 규칙</h2><button className="mt-btn mt-btn--primary mt-btn--sm" onClick={() => { updateSettings(draft); toast('저장했어요.'); }}>저장</button></div>
          {FIELDS.map((f) => (
            <div key={f.key} className="mt-setting">
              <div><b>{f.label}</b><small>{f.help}</small></div>
              <span><input className="mt-input mt-num" type="number" min={0} value={draft[f.key] ?? (f.key === 'autoBanReports' ? AUTO_BAN_REPORTS : 0)} onChange={(e) => setDraft({ ...draft, [f.key]: Number(e.target.value) })} aria-label={f.label} /> <span className="mt-sub">{f.unit}</span></span>
            </div>
          ))}
        </div>
        <div className="mt-grid">
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>관심사 목록 {interests.length}개</h2></div>
            <div className="mt-chips mt-mb-3">
              {interests.map((i) => (
                <span key={i.id} className="mt-chip">{i.label}<button className="mt-chip__x" onClick={() => removeInterest(i.id)} aria-label={`${i.label} 삭제`}>×</button></span>
              ))}
            </div>
            <form className="mt-toolbar mt-toolbar--flat" onSubmit={(e) => { e.preventDefault(); if (label.trim()) { addInterest(label.trim()); setLabel(''); } }}>
              <input className="mt-input mt-input--md" placeholder="관심사 이름" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="관심사 이름" />
              <button className="mt-btn">추가</button>
            </form>
          </div>
          <div className="mt-card mt-section">
            <div className="mt-section__title"><h2>예시 데이터</h2></div>
            <p className="mt-sub mt-mb-3">시연하며 바꾼 조치 · 설정을 처음 상태로 되돌려요.</p>
            <button className="mt-btn" onClick={() => { reset(); setDraft(useAdminStore.getState().settings); toast('예시 데이터를 처음 상태로 되돌렸어요.'); }}>초기화</button>
          </div>
        </div>
      </div>
    </>
  );
}
