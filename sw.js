/* DRAKOB: chỉ dùng cho thông báo nhắc học. Không lưu bộ nhớ đệm, không chặn yêu cầu nào của trang. */
'use strict';
self.addEventListener('message', function (e) { if (e.data === 'SKIP') self.skipWaiting(); });

function vnDay(t) { return new Date(t + 7 * 3600e3).toISOString().slice(0, 10); }
function readState() {
  return caches.open('dkhoc')
    .then(function (c) { return c.match('/dkhoc-state'); })
    .then(function (r) { return r ? r.json() : null; })
    .catch(function () { return null; });
}
var TIPS = [
  'Một bộ bài chỉ mất vài phút.',
  'Ôn lại một bài cũ để nhớ lâu hơn.',
  'Thử một mức khó hơn hôm qua xem sao.',
  'Chỗ nào chưa hiểu thì hỏi AI ngay nhé.'
];

self.addEventListener('push', function (e) {
  e.waitUntil(readState().then(function (s) {
    var now = Date.now();
    var keep = s && s.streak > 0 && s.lastDay === vnDay(now - 864e5);
    var tip = TIPS[Math.floor(now / 864e5) % TIPS.length];
    return self.registration.showNotification(keep ? '🔥 Giữ chuỗi ' + s.streak + ' ngày' : '📚 Đến giờ học rồi', {
      body: keep ? 'Làm một bộ bài hôm nay để không mất chuỗi. ' + tip : 'Bắt đầu chuỗi mới hôm nay. ' + tip,
      tag: 'dkhoc-daily',
      data: { url: '/?hoc=1' }
    });
  }));
});

// Nhắc học thì mở màn Học tập; thông báo AI trả lời xong thì mở đúng cuộc trò chuyện.
self.addEventListener('notificationclick', function (e) {
  e.notification.close();
  var study = e.notification.tag === 'dkhoc-daily';
  var cid = e.notification.data && e.notification.data.cid;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(function (list) {
    for (var i = 0; i < list.length; i++) {
      var p = new URL(list[i].url).pathname;
      if (p === '/' || p === '/index.html') {
        list[i].postMessage(study ? 'dkhoc-open' : { dkConv: cid });
        return list[i].focus();
      }
    }
    return self.clients.openWindow(study ? '/?hoc=1' : '/');
  }));
});
