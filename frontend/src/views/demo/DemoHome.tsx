/**
 * 시연 홈 — 앱 화면 두 개(user1 · user2)를 나란히 띄우고 관리자로 가는 길을 둔다.
 * 앱은 Expo 웹 빌드(/app/)를 iframe 으로 띄운다. 같은 주소라 두 화면이 브라우저 저장소로 대화를 주고받는다.
 */
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { DOC_LINKS, SITE } from '@/config/site';
import { Icon } from '@/components/ui/Icon';

/** device : iphone(다이내믹 아일랜드) · galaxy(펀치홀 · 얇은 테두리) — 모양만 다르고 같은 앱 */
function Phone({ as, label, device }: { as: string; label: string; device: 'iphone' | 'galaxy' }) {
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    fetch('/app/index.html', { method: 'GET' })
      .then((r) => setOk(r.ok && (r.headers.get('content-type') ?? '').includes('html')))
      .catch(() => setOk(false));
  }, []);
  return (
    <div className="mt-phone-wrap">
      <div className="mt-phone-wrap__label"><span className="mt-badge mt-badge--primary">{as}</span>{label}<span className="mt-muted mt-small">{device === 'galaxy' ? '갤럭시' : '아이폰'}</span></div>
      <div className={`mt-phone mt-phone--${device}`}>
        {/* 상태 표시줄 — 카메라(아일랜드 · 펀치홀)가 앱 화면을 가리지 않게 앱은 그 아래부터 */}
        <div className="mt-phone__status" aria-hidden="true"><span>{device === 'galaxy' ? '15:00' : '3:00'}</span><span>▂▄▆ ᯤ ▮</span></div>
        <div className="mt-phone__notch" />
        {device === 'galaxy' && <><i className="mt-phone__key mt-phone__key--vol" /><i className="mt-phone__key mt-phone__key--power" /></>}
        <div className="mt-phone__screen">
        {ok ? (
          <iframe src={`/app/?as=${as}`} title={`${label} 앱 화면`} />
        ) : (
          <div className="mt-phone__empty">
            {ok === null ? '불러오는 중…' : (
              <div>
                <p className="mt-phone__emoji"><Icon name="phone" /></p>
                <p><b>앱 웹 빌드가 아직 없어요</b></p>
                <p className="mt-text-sm mt-mt-2">app 폴더에서 <code>npm run export:web</code></p>
              </div>
            )}
          </div>
        )}
        </div>
      </div>
    </div>
  );
}

export default function DemoHome() {
  return (
    <div className="mt-demo">
      <div className="mt-demo__head">
        <div>
          <h1><span className="mt-logo"><Icon name="heart" /></span>{SITE.name} 프로토타입</h1>
          <p>사진 · 관심사로 프로필을 만들고, 근처나 랜덤으로 만난 상대와 바로 대화해요. 모든 데이터는 예시예요.</p>
        </div>
        <div className="mt-actions">
          {DOC_LINKS.map((d) => <a key={d.href} href={d.href} target="_blank" rel="noreferrer" className="mt-btn mt-btn--lg">{d.label} ↗</a>)}
          <Link to="/admin" className="mt-btn mt-btn--primary mt-btn--lg">관리자 페이지 →</Link>
        </div>
      </div>
      <div className="mt-demo__body">
        <Phone as="user1" label="봄날 (사용자 1)" device="iphone" />
        <Phone as="user2" label="여름바다 (사용자 2)" device="galaxy" />
        <div className="mt-demo__side">
          <div className="mt-card">
            <h2>이렇게 눌러 보세요</h2>
            <ol>
              <li>두 화면에서 각각 <b>로그인</b> (user1 · user2 / 1234)</li>
              <li><b>홈</b>에서 오늘 할 일을 보고, 왼쪽 <b>채팅</b> 탭 → 여름바다와의 대화방</li>
              <li>메시지를 보내면 오른쪽 화면에 바로 와요</li>
              <li>오른쪽에서 읽으면 왼쪽의 <b>1</b>이 사라져요</li>
              <li><b>탐색</b> 탭에서 근처 카드를 넘기고, 랜덤으로 연결해 보세요</li>
              <li>대화방 메뉴 → <b>신고</b> 하면 관리자 신고 목록에 떠요</li>
            </ol>
          </div>
          <div className="mt-card">
            <h2>임시 계정 (예시 전용)</h2>
            <table>
              <tbody>
                <tr><td>관리자</td><td><code>admin</code> / <code>1234</code></td></tr>
                <tr><td>사용자 1</td><td><code>user1</code> / <code>1234</code></td></tr>
                <tr><td>사용자 2</td><td><code>user2</code> / <code>1234</code></td></tr>
              </tbody>
            </table>
            <p className="mt-muted mt-small mt-mt-2">서버 없이 이 브라우저 안에서만 동작해요.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
