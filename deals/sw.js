// 새 매물판(deals/) 전용. 아무것도 저장하지 않고 그대로 인터넷에서 받는다(홈 화면 설치 조건용).
// 범위는 /parts-inventory/deals/ 뿐이라 재고 앱(/parts-inventory/sw.js)과 겹치지 않는다.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', () => {});
