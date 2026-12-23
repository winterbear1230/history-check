/* ============================================================================
   도전 2-1 세계사 완강 · app.js
   ----------------------------------------------------------------------------
   [22개정] 2026 한끝 역사 ①-1 (비상교육) 49강 인강 필기인증 공유 표

   · Supabase 프로젝트가 config.js 에 설정되어 있으면 서버 RPC 모드로,
     비어 있으면 이 기기의 localStorage 만 쓰는 '로컬 미리보기(데모) 모드'로 동작합니다.
   · 공용 비밀번호와 개인 비밀번호는 코드에 없습니다. (서버 RPC가 bcrypt 해시로 확인)
   ========================================================================== */
(function () {
  'use strict';

  window.__hcReady = false;
  window.addEventListener('error', function (e) {
    window.__hcLastError = String((e && e.message) || e);
  });

  /* ==========================================================================
     0. 설정
     ========================================================================== */
  var CFG = window.HC_CONFIG || {};
  var SUPABASE_URL = String(CFG.SUPABASE_URL || '').trim().replace(/\/+$/, '');
  var SUPABASE_ANON_KEY = String(CFG.SUPABASE_ANON_KEY || '').trim();
  var ROOM_ID = String(CFG.ROOM_ID || 'history49');

  function isRemote() { return !!(SUPABASE_URL && SUPABASE_ANON_KEY); }

  var KEYS = {
    unlocked: 'hc.v1.unlocked',
    pass: 'hc.v1.pass',
    me: 'hc.v1.me',
    autoMe: 'hc.v1.autoMe',
    admin: 'hc.v1.admin',
    lastNick: 'hc.v1.lastNick',
    notesOpen: 'hc.v1.notesOpen',
    demoRoom: 'hc.v1.demo.room'
  };

  // 데모(로컬 미리보기) 모드에서만 쓰는 공용 비밀번호 확인용 해시.
  // 평문은 코드 어디에도 없습니다. (SHA-256("hc-demo-v1:" + 입력값))
  var DEMO_PASS_SALT = 'hc-demo-v1:';
  var DEMO_PASS_HASH = 'b80399d6c6b140837e07c818ba0282acc59afc9b0b096978c7f62f39143fdd2b';
  // 데모 모드 전용 관리자 비번 확인용 해시 (SHA-256("hc-admin-demo-v1:" + 입력값)) — 평문 없음
  var DEMO_ADMIN_SALT = 'hc-admin-demo-v1:';
  var DEMO_ADMIN_HASH = 'e391466e5b63b2003133707c62887f836c2cd9f61c44806a18d1774cb6fb382c';
  var DEMO_VERSION = 2;
  var LIMITS = { imageChars: 900000, thumbChars: 60000, clientImageChars: 800000, clientThumbChars: 55000 };

  /* ==========================================================================
     1. 49강 강좌 · 7주차 일정 (고정)
     ========================================================================== */
  var LECTURES = [
    '1-(1) 역사의 의미',
    '1-(2) 역사 학습의 목적',
    '2-(1) 역사 자료의 활용법',
    '2-(2) 역사 탐구의 절차와 방법',
    'Ⅰ단원 문제 핵심유형과 대단원마무리로 실력대박!',
    '[교과서를 정복하라!] 1단원 완벽 총정리_비상교육',
    '1-(1) 인류의 출현~선사 문화의 발달',
    '1-(2) 고대 문명의 발생',
    '1-(3) 메소포타미아 문명과 이집트 문명',
    '1-(4) 인도 문명과 중국 문명',
    '2-(1) 페르시아 제국의 성장',
    '2-(2) 고대 지중해 세계의 형성',
    '2-(3) 알렉산드로스 제국과 헬레니즘 문화',
    '2-(4) 로마 제국의 성장',
    '3-(1) 고대 동아시아 세계의 형성(춘추 전국, 진)',
    '3-(2) 고대 동아시아 세계의 형성(한)',
    '3-(3) 고대 인도 세계의 형성',
    '3-(4) 고대 유라시아의 동서 교류',
    'Ⅱ단원 문제 핵심유형과 대단원마무리로 실력대박!',
    '[교과서를 정복하라!] 2단원 완벽 총정리_비상교육',
    '1-(1) 위진 남북조 시대의 시작',
    '1-(2) 수와 당의 중국 통일',
    '1-(3) 만주와 한반도, 일본의 고대 국가 성장',
    '1-(4) 동아시아 문화권의 형성',
    '2-(1) 서아시아의 사산 왕조 페르시아',
    '2-(2) 인도의 굽타 왕조',
    '2-(3) 이슬람 세계의 성장',
    '2-(4) 이슬람 문화권의 형성',
    '2-(5) 유럽 세계의 변화',
    '3-(1) 서유럽 봉건 사회의 성립(주종 관계와 장원제)',
    '3-(2) 서유럽 봉건 사회의 성립(중세 서유럽 문화)',
    '3-(3) 이슬람 세계와 크리스트교 세계의 충돌과 교류',
    '3-(4) 중세 서유럽 사회의 위기와 변화',
    '3-(5) 유럽의 르네상스',
    'Ⅲ단원 문제 핵심유형과 대단원마무리로 실력대박!',
    '[교과서를 정복하라!] 3단원 완벽 총정리_비상교육',
    '1-(1) 송의 발전과 북방 민족의 성장(송의 정치)',
    '1-(2) 송의 발전과 북방 민족의 성장(송의 경제와 사회)',
    '1-(3) 몽골 제국의 성립과 원의 중국 지배',
    '1-(4) 원의 경제와 사회',
    '2-(1) 명과 청의 성립과 발전',
    '2-(2) 명과 청의 경제, 사회, 문화',
    '2-(3) 일본 무사 정권의 성립',
    '2-(4) 무굴 제국의 발전',
    '3-(1) 오스만 제국의 성장',
    '3-(2) 새로운 항로의 개척',
    '3-(3) 재정, 군사 국가의 등장',
    'Ⅳ단원 문제 핵심유형과 대단원마무리로 실력대박!',
    '[교과서를 정복하라!] 4단원 완벽 총정리_비상교육'
  ];

  // 49강 강의시간(분) — 온리원 「역사① 2-1 한끝 : 비상」(윤미 선생님, lp_idx=140565) 학습목차의 강의시간
  //   5·19·35·48강 = 윤.대.박! / 6·20·36·49강 = 교과서를 정복하라! 총정리
  var LECTURE_MINUTES = [
    33, 22, 21, 22, 28, 11, 43, 19, 35, 45,
    35, 45, 20, 54, 34, 43, 41, 28, 43, 34,
    36, 46, 43, 25, 19, 30, 37, 27, 39, 35,
    31, 34, 40, 34, 54, 39, 36, 27, 29, 35,
    45, 33, 42, 27, 39, 36, 49, 47, 32
  ];

  var START_YMD = '2027-01-02'; // 토요일 · 1강
  var DOW = ['일', '월', '화', '수', '목', '금', '토'];

  // 설연휴 4일은 강의 배정 날짜에서 건너뛴다 (35강 2/5 금 → 다음 행 36강 2/10 수)
  var SKIP_YMD = ['2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09'];

  // 주차 구분 (8주차)
  //   from~to   : 표에 보이는 강좌 번호 범위
  //   start~end : 표에 보이는 날짜 범위 (설연휴 때문에 5주차·6주차는 5일)
  //   windowStart ~ deadline : 그 주 '인증 횟수'를 세는 구간 (KST)
  //                 (직전 주 마감 다음 날 00:00 ~ 이번 주 마감 23:59:59, 연속)
  //   minCount  : 그 주 기간에 인증하면 통과하는 최소 횟수
  //                 (설연휴가 낀 5·6주차는 4회로 완화 / 8주차는 횟수 규칙 없이 누적 49강 완강 기준)
  //   goal      : 그 주 마감까지의 목표 누적 강수
  var WEEKS = [
    { no: 1, from: 1, to: 9, start: '2027-01-02', end: '2027-01-10', windowStart: '2027-01-02', deadline: '2027-01-10T23:59:59+09:00', goal: 9, minCount: 5 },
    { no: 2, from: 10, to: 16, start: '2027-01-11', end: '2027-01-17', windowStart: '2027-01-11', deadline: '2027-01-17T23:59:59+09:00', goal: 16, minCount: 5 },
    { no: 3, from: 17, to: 23, start: '2027-01-18', end: '2027-01-24', windowStart: '2027-01-18', deadline: '2027-01-24T23:59:59+09:00', goal: 23, minCount: 5 },
    { no: 4, from: 24, to: 30, start: '2027-01-25', end: '2027-01-31', windowStart: '2027-01-25', deadline: '2027-01-31T23:59:59+09:00', goal: 30, minCount: 5 },
    { no: 5, from: 31, to: 35, start: '2027-02-01', end: '2027-02-05', windowStart: '2027-02-01', deadline: '2027-02-07T23:59:59+09:00', goal: 35, minCount: 4, note: '설연휴 2/6~2/9 제외' },
    { no: 6, from: 36, to: 40, start: '2027-02-10', end: '2027-02-14', windowStart: '2027-02-08', deadline: '2027-02-14T23:59:59+09:00', goal: 40, minCount: 4, note: '설연휴 끝 · 2/10 재개' },
    { no: 7, from: 41, to: 47, start: '2027-02-15', end: '2027-02-21', windowStart: '2027-02-15', deadline: '2027-02-21T23:59:59+09:00', goal: 47, minCount: 5 },
    { no: 8, from: 48, to: 49, start: '2027-02-22', end: '2027-02-23', windowStart: '2027-02-22', deadline: '2027-02-23T23:59:59+09:00', goal: 49, minCount: null, note: '마무리 2일 · 최종 완강' }
  ];

  /* ==========================================================================
     2. 날짜 도구 (모두 한국 시간 KST = UTC+9 고정)
     ========================================================================== */
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  function ymdToUtc(ymd) {
    var p = String(ymd).split('-');
    return new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  }
  function ymdAddDays(ymd, days) {
    var d = ymdToUtc(ymd);
    d.setUTCDate(d.getUTCDate() + days);
    return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate());
  }
  function ymdDow(ymd) { return ymdToUtc(ymd).getUTCDay(); } // 0=일 … 6=토
  function shortYmd(ymd) {
    var p = String(ymd).split('-');
    return (+p[1]) + '/' + (+p[2]);
  }
  function kstYmd(ms) { return new Date(ms + 9 * 3600 * 1000).toISOString().slice(0, 10); }
  function kstClock(ms) {
    var d = new Date(ms + 9 * 3600 * 1000);
    return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes());
  }
  function kstDateTime(ms) { return shortYmd(kstYmd(ms)) + ' ' + kstClock(ms); }
  function parseTime(v) {
    if (typeof v === 'number') return v;
    var t = Date.parse(v);
    return isFinite(t) ? t : NaN;
  }
  function weekDeadlineLabel(w) {
    var ms = Date.parse(w.deadline);
    var ymd = kstYmd(ms);
    return shortYmd(ymd) + '(' + DOW[ymdDow(ymd)] + ') 23:59';
  }
  function weekRangeLabel(w) {
    return shortYmd(w.start) + '(' + DOW[ymdDow(w.start)] + ') ~ ' + shortYmd(w.end) + '(' + DOW[ymdDow(w.end)] + ')';
  }
  function humanLeft(diffMs) {
    if (diffMs <= 0) return '0분';
    var mins = Math.floor(diffMs / 60000);
    var days = Math.floor(mins / 1440);
    var hrs = Math.floor((mins % 1440) / 60);
    var m = mins % 60;
    if (days > 0) return days + '일 ' + hrs + '시간';
    if (hrs > 0) return hrs + '시간 ' + m + '분';
    return Math.max(1, m) + '분';
  }

  /* 강좌별 날짜·요일·주차 (설연휴 2/6~2/9 건너뜀) */
  function lectureYmd(no) {
    var ymd = START_YMD;
    var left = no - 1;
    while (left > 0) {
      ymd = ymdAddDays(ymd, 1);
      if (SKIP_YMD.indexOf(ymd) === -1) left--;
    }
    return ymd;
  }
  var LECTURE_INFO = LECTURES.map(function (title, i) {
    var no = i + 1;
    var ymd = lectureYmd(no);
    var w = null;
    for (var k = 0; k < WEEKS.length; k++) {
      if (no >= WEEKS[k].from && no <= WEEKS[k].to) { w = WEEKS[k]; break; }
    }
    var minutes = LECTURE_MINUTES[i];
    return { no: no, title: title, minutes: minutes, titleWithTime: title + ' (' + minutes + '분)', ymd: ymd, month: +ymd.slice(5, 7), day: +ymd.slice(8, 10), dow: ymdDow(ymd), week: w ? w.no : 0 };
  });

  /* ==========================================================================
     3. SHA-256 (데모 모드 전용 — 로컬 비밀번호 해시)
     ========================================================================== */
  var SHA_K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function sha256Hex(text) {
    var bytes = new TextEncoder().encode(String(text));
    var l = bytes.length;
    var padLen = ((l + 9 + 63) >> 6) << 6; // 64의 배수 (1바이트 0x80 + 8바이트 길이 포함)
    var buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[l] = 0x80;
    var dv = new DataView(buf.buffer);
    var bitsHi = Math.floor(l / 0x20000000);
    var bitsLo = (l << 3) >>> 0;
    dv.setUint32(padLen - 8, bitsHi);
    dv.setUint32(padLen - 4, bitsLo);

    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var w = new Uint32Array(64);
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

    for (var off = 0; off < padLen; off += 64) {
      var i;
      for (i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4);
      for (i = 16; i < 64; i++) {
        var s0 = (rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3)) >>> 0;
        var s1 = (rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10)) >>> 0;
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) >>> 0;
        var ch = ((e & f) ^ (~e & g)) >>> 0;
        var t1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        var S0 = (rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) >>> 0;
        var maj = ((a & b) ^ (a & c) ^ (b & c)) >>> 0;
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0; H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0; H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    var out = '';
    for (var k = 0; k < 8; k++) out += ('00000000' + H[k].toString(16)).slice(-8);
    return out;
  }

  /* ==========================================================================
     4. 주간 통과 · 「완강 실패」 판정 로직 (순수 함수, KST 기준)
        - 지난 주차(마감 23:59:59 KST 이후)마다 순서대로:
            그 주차 기간 안에 올린 인증 횟수 >= 5   또는
            마감 시각까지 누적 인증 강수 >= 그 주차 목표 누적 강수
        - 어느 한 주차라도 둘 다 못 채우면 잠금(완강 실패)
     ========================================================================== */
  var WEEK_WINDOWS = WEEKS.map(function (w) {
    return {
      no: w.no, goal: w.goal, minCount: w.minCount,
      startMs: Date.parse(w.windowStart + 'T00:00:00+09:00'), deadlineMs: Date.parse(w.deadline)
    };
  });

  // 한 주차 통과 조건: (그 주 인증 횟수 >= minCount) 또는 (마감까지 누적 >= goal)
  //   8주차(minCount 없음)는 누적 49강 완강만으로 판정한다.
  function weekPassed(ww, inWeek, cum) {
    if (ww.minCount != null && inWeek >= ww.minCount) return true;
    return cum >= ww.goal;
  }
  function weekRuleText(w) {
    if (w.minCount == null) return '누적 ' + w.goal + '강 완강';
    return '주 ' + w.minCount + '회↑ 또는 누적 ' + w.goal + '강';
  }

  function evaluateParticipant(checks, nowMs) {
    var times = [];
    (checks || []).forEach(function (c) {
      var t = parseTime(c && (c.certified_at != null ? c.certified_at : c));
      if (isFinite(t)) times.push(t);
    });

    var locked = false;
    var failedWeek = null;

    var weeks = WEEK_WINDOWS.map(function (ww) {
      var inWeek = 0;
      var cum = 0;
      for (var i = 0; i < times.length; i++) {
        var t = times[i];
        if (t >= ww.startMs && t <= ww.deadlineMs) inWeek++;
        if (t <= ww.deadlineMs) cum++;
      }
      var closed = nowMs > ww.deadlineMs;
      var passed = null;
      if (closed) {
        passed = weekPassed(ww, inWeek, cum);
        if (!passed && !locked) { locked = true; failedWeek = ww.no; }
      }
      return {
        no: ww.no, goal: ww.goal, minCount: ww.minCount, startMs: ww.startMs, deadlineMs: ww.deadlineMs,
        inWeek: inWeek, cum: cum, closed: closed, passed: passed
      };
    });

    var currentWeekNo = null;
    for (var k = 0; k < weeks.length; k++) {
      if (!weeks[k].closed) { currentWeekNo = weeks[k].no; break; }
    }

    return {
      locked: locked,
      failedWeek: failedWeek,
      weeks: weeks,
      currentWeekNo: currentWeekNo,
      total: times.length,
      completed: times.length >= 49
    };
  }

  /* ==========================================================================
     5. 오류 · Supabase RPC
     ========================================================================== */
  function ApiError(status, code, message) {
    this.name = 'ApiError';
    this.status = status;
    this.code = code || null;
    this.message = message || '요청을 처리하지 못했어요.';
  }
  ApiError.prototype = Object.create(Error.prototype);
  ApiError.prototype.constructor = ApiError;

  function isKorean(s) { return /[\uAC00-\uD7A3]/.test(String(s || '')); }

  function errMessage(err, fallback) {
    if (err && err.name === 'ApiError' && isKorean(err.message)) return err.message;
    if (err && err.name !== 'ApiError' && isKorean(err.message)) return err.message;
    return fallback || '문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.';
  }

  function isRoomPassError(err) {
    return !!(err && err.name === 'ApiError' && err.code === '28000' && /공용 비밀번호/.test(String(err.message || '')));
  }

  function rpc(fn, body) {
    if (!isRemote()) return Promise.reject(new Error('no-server'));
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 20000) : null;
    return fetch(SUPABASE_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST',
      headers: {
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify(body || {}),
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (res) {
      return res.text().then(function (text) {
        if (timer) clearTimeout(timer);
        if (!res.ok) {
          var msg = text;
          var code = null;
          try {
            var j = JSON.parse(text);
            msg = j.message || j.hint || j.error || text;
            code = j.code || null;
          } catch (e) { /* text 그대로 */ }
          throw new ApiError(res.status, code, msg);
        }
        if (!text) return null;
        try { return JSON.parse(text); } catch (e) { return text; }
      });
    }, function () {
      if (timer) clearTimeout(timer);
      throw new Error('네트워크 연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.');
    });
  }

  /* 실제 Supabase 프로젝트 모드 */
  var remoteStore = {
    mode: 'remote',
    verifyPasscode: function (pass) {
      return rpc('verify_room_passcode', { p_passcode: pass, p_room_id: ROOM_ID }).then(function (v) { return v === true; });
    },
    listRoom: function (pass) {
      return rpc('hc_list_room', { p_passcode: pass, p_room_id: ROOM_ID });
    },
    addParticipant: function (pass, nickname, pw) {
      return rpc('hc_add_participant', { p_passcode: pass, p_room_id: ROOM_ID, p_nickname: nickname, p_pw: pw });
    },
    login: function (pass, nickname, pw) {
      return rpc('hc_login_participant', { p_passcode: pass, p_room_id: ROOM_ID, p_nickname: nickname, p_pw: pw });
    },
    getShot: function (pass, participantId, lectureNo) {
      return rpc('hc_get_shot', { p_passcode: pass, p_room_id: ROOM_ID, p_participant_id: participantId, p_lecture_no: lectureNo });
    },
    uploadShot: function (pass, nickname, pw, lectureNo, image, thumb) {
      return rpc('hc_upload_shot', {
        p_passcode: pass, p_room_id: ROOM_ID, p_nickname: nickname, p_pw: pw,
        p_lecture_no: lectureNo, p_image: image, p_thumb: thumb
      });
    },
    deleteShot: function (pass, nickname, pw, lectureNo) {
      return rpc('hc_delete_shot', {
        p_passcode: pass, p_room_id: ROOM_ID, p_nickname: nickname, p_pw: pw, p_lecture_no: lectureNo
      });
    },
    listNotes: function (pass) {
      return rpc('hc_list_notes', { p_passcode: pass, p_room_id: ROOM_ID });
    },
    addNote: function (pass, nickname, pw, body) {
      return rpc('hc_add_note', {
        p_passcode: pass, p_room_id: ROOM_ID, p_nickname: nickname, p_pw: pw, p_body: body
      });
    },
    deleteNote: function (pass, nickname, pw, noteId) {
      return rpc('hc_delete_note', {
        p_passcode: pass, p_room_id: ROOM_ID, p_nickname: nickname, p_pw: pw, p_note_id: noteId
      });
    },
    /* ---------- 관리자 (supabase-admin.sql) ---------- */
    adminLogin: function (pass, adminPw) {
      return rpc('hc_admin_login', { p_passcode: pass, p_admin_pw: adminPw, p_room_id: ROOM_ID }).then(function (v) { return v === true; });
    },
    adminToggleUnlock: function (pass, adminPw, participantId, bypass) {
      return rpc('hc_admin_toggle_unlock', {
        p_passcode: pass, p_admin_pw: adminPw, p_participant_id: participantId, p_bypass: !!bypass, p_room_id: ROOM_ID
      });
    },
    adminResetPw: function (pass, adminPw, participantId, newPw) {
      return rpc('hc_admin_reset_pw', {
        p_passcode: pass, p_admin_pw: adminPw, p_participant_id: participantId, p_new_pw: newPw, p_room_id: ROOM_ID
      });
    },
    adminDeleteParticipant: function (pass, adminPw, participantId) {
      return rpc('hc_admin_delete_participant', {
        p_passcode: pass, p_admin_pw: adminPw, p_participant_id: participantId, p_room_id: ROOM_ID
      });
    },
    adminDeleteNote: function (pass, adminPw, noteId) {
      return rpc('hc_admin_delete_note', {
        p_passcode: pass, p_admin_pw: adminPw, p_note_id: noteId, p_room_id: ROOM_ID
      });
    }
  };

  /* ==========================================================================
     6. 로컬 미리보기(데모) 저장소 — 이 기기의 localStorage 에만 저장
     ========================================================================== */
  var demoOverrideState; // undefined = 아직 안 읽음, null = 없음, number = ?now= 값

  function demoNowMs() {
    if (demoOverrideState === undefined) {
      demoOverrideState = null;
      try {
        var q = new URLSearchParams(window.location.search);
        var raw = q.get('now');
        if (raw) {
          var fixed = raw.replace(/ /g, '+');
          var t = Date.parse(fixed);
          if (isFinite(t)) demoOverrideState = t;
        }
      } catch (e) { /* ignore */ }
    }
    return demoOverrideState !== null ? demoOverrideState : Date.now();
  }

  function normNick(s) { return String(s == null ? '' : s).trim().replace(/\s+/g, ' '); }
  function demoUid() { return 'd-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
  function randHex(n) {
    var out = '';
    for (var i = 0; i < n; i++) out += Math.floor(Math.random() * 16).toString(16);
    return out;
  }
  function demoPwHash(salt, pw) { return sha256Hex('hc-pw-v1:' + salt + ':' + pw); }

  function seededRandom(seed) {
    var s = (seed % 2147483647);
    if (s <= 0) s += 2147483646;
    return function () {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function encodeCanvas(c, q) {
    var url = c.toDataURL('image/webp', q);
    if (url.indexOf('data:image/webp') !== 0) url = c.toDataURL('image/jpeg', q);
    return url;
  }

  function roundRectPath(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y);
    g.arcTo(x + w, y, x + w, y + h, r);
    g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r);
    g.arcTo(x, y, x + w, y, r);
    g.closePath();
  }

  /* 데모 시드용 가짜 필기 사진(캔버스로 그림) */
  function demoShotImage(lecture, variant, dateLabel) {
    var W = 480, H = 640;
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var g = c.getContext('2d');
    var pals = [
      ['#f8f2e4', '#e6dcc5', '#f3dfd2'],
      ['#eef3f8', '#d6e0e9', '#dde8f3'],
      ['#f6eff3', '#e5d6de', '#f0dfe9'],
      ['#eef4ec', '#d6e3d5', '#e0eedb'],
      ['#f5f1e6', '#e3dcc6', '#e9e4d3']
    ];
    var pal = pals[(lecture.no * 3 + variant) % pals.length];
    var FONT = '"Apple SD Gothic Neo", "Noto Sans KR", "Malgun Gothic", sans-serif';

    g.fillStyle = pal[0]; g.fillRect(0, 0, W, H);
    g.strokeStyle = pal[1]; g.lineWidth = 1.5;
    for (var y = 104; y < H - 26; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
    g.strokeStyle = 'rgba(205, 92, 84, .42)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(46, 0); g.lineTo(46, H); g.stroke();

    g.fillStyle = pal[2]; g.fillRect(0, 0, W, 74);
    g.fillStyle = '#2a2542';
    g.textBaseline = 'middle'; g.textAlign = 'left';
    g.font = '800 28px ' + FONT;
    g.fillText(lecture.no + '강', 60, 38);
    var numW = g.measureText(lecture.no + '강').width;

    g.font = '700 15px ' + FONT;
    g.fillStyle = '#40369f';
    var tx = 60 + numW + 14;
    var maxW = W - tx - 14;
    var title = lecture.title;
    var lines = [''];
    for (var ci = 0; ci < title.length; ci++) {
      var next = lines[lines.length - 1] + title[ci];
      if (g.measureText(next).width > maxW && lines[lines.length - 1] !== '') {
        if (lines.length === 2) { lines[1] = lines[1].slice(0, -1) + '…'; break; }
        lines.push(title[ci]);
      } else {
        lines[lines.length - 1] = next;
      }
    }
    for (var li = 0; li < lines.length; li++) g.fillText(lines[li], tx, 26 + li * 21);

    var rnd = seededRandom(lecture.no * 977 + variant * 131 + 7);
    g.lineCap = 'round'; g.lineJoin = 'round';
    for (var line = 0; line < 15; line++) {
      var baseY = 118 + line * 32;
      var x = 62;
      var endX = W - 26 - rnd() * 110;
      while (x < endX) {
        var wordLen = 18 + rnd() * 46;
        if (rnd() < 0.12) { x += 18 + rnd() * 20; continue; }
        var accent = rnd() < 0.16;
        g.strokeStyle = accent ? '#40369f' : 'rgba(42, 37, 66, .82)';
        g.lineWidth = accent ? 3 : 2.2;
        g.beginPath();
        var segs = Math.max(3, Math.round(wordLen / 7));
        for (var s = 0; s <= segs; s++) {
          var px = x + (wordLen * s / segs);
          var py = baseY - 2 + Math.sin(s * 2.1 + line + rnd() * 0.6) * (3 + rnd() * 2.5) - ((s % 2) * 2);
          if (s === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.stroke();
        if (rnd() < 0.18) {
          g.strokeStyle = 'rgba(200, 74, 72, .8)'; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, baseY + 6); g.lineTo(x + wordLen, baseY + 4); g.stroke();
        }
        x += wordLen + 6 + rnd() * 8;
      }
    }

    g.strokeStyle = 'rgba(64, 54, 159, .55)'; g.lineWidth = 2.2;
    roundRectPath(g, 62, H - 92, W - 108, 58, 10); g.stroke();
    g.fillStyle = '#40369f';
    g.font = '700 14px ' + FONT;
    g.fillText('오늘의 핵심 정리 ✎', 76, H - 66);
    g.fillStyle = 'rgba(42, 37, 66, .5)';
    g.font = '600 12px ' + FONT;
    g.fillText('인강 듣고 직접 정리한 필기', 76, H - 46);

    g.fillStyle = 'rgba(42, 37, 66, .6)';
    g.font = '700 13px ' + FONT;
    g.textAlign = 'right';
    g.fillText((dateLabel || '') + ' 인증', W - 16, H - 12);
    g.textAlign = 'left';

    var full = encodeCanvas(c, 0.62);
    var t = document.createElement('canvas');
    t.width = 180; t.height = 240;
    var tg = t.getContext('2d');
    tg.imageSmoothingEnabled = true; tg.imageSmoothingQuality = 'high';
    tg.drawImage(c, 0, 0, 180, 240);
    var thumb = encodeCanvas(t, 0.6);
    return { image_data: full, thumb_data: thumb };
  }

  // 데모 시드 (미리보기용 샘플 3명) — 2027-01-18 20:00 KST 기준으로 보면 상태가 잘 드러남
  //   역사탐험가(1001): 1주차에 16강을 미리 몰아 올려 1·2주차를 누적 목표로 통과, 3주차 진행 중
  //   필기왕(1002):      매주 5회 인증으로 통과
  //   느긋한토끼(1003):  1주차에 3회만 올려 완강 실패(잠금)
  var DEMO_SEED = [
    {
      nickname: '역사탐험가', pw: '1001', created: '2027-01-01T10:00:00+09:00',
      checks: [
        [1, '2027-01-02T10:05:00+09:00'], [2, '2027-01-02T10:40:00+09:00'], [3, '2027-01-02T11:20:00+09:00'],
        [4, '2027-01-02T12:00:00+09:00'], [5, '2027-01-02T13:30:00+09:00'], [6, '2027-01-02T15:10:00+09:00'],
        [7, '2027-01-03T10:00:00+09:00'], [8, '2027-01-03T10:45:00+09:00'], [9, '2027-01-03T11:30:00+09:00'],
        [10, '2027-01-03T13:00:00+09:00'], [11, '2027-01-03T14:10:00+09:00'], [12, '2027-01-03T15:20:00+09:00'],
        [13, '2027-01-04T10:00:00+09:00'], [14, '2027-01-04T10:35:00+09:00'], [15, '2027-01-04T11:20:00+09:00'],
        [16, '2027-01-04T13:05:00+09:00'],
        [17, '2027-01-18T09:05:00+09:00'], [18, '2027-01-18T09:50:00+09:00'], [19, '2027-01-18T11:10:00+09:00']
      ]
    },
    {
      nickname: '필기왕', pw: '1002', created: '2027-01-02T09:00:00+09:00',
      checks: [
        [1, '2027-01-02T19:00:00+09:00'], [2, '2027-01-03T20:10:00+09:00'], [3, '2027-01-04T21:00:00+09:00'],
        [4, '2027-01-09T14:00:00+09:00'], [5, '2027-01-10T22:40:00+09:00'],
        [6, '2027-01-12T19:30:00+09:00'], [7, '2027-01-13T20:00:00+09:00'], [8, '2027-01-15T21:15:00+09:00'],
        [9, '2027-01-16T18:20:00+09:00'], [10, '2027-01-17T22:30:00+09:00'],
        [11, '2027-01-18T08:30:00+09:00']
      ]
    },
    {
      nickname: '느긋한토끼', pw: '1003', created: '2027-01-02T09:30:00+09:00',
      checks: [
        [1, '2027-01-02T20:00:00+09:00'], [2, '2027-01-05T21:00:00+09:00'], [3, '2027-01-09T22:00:00+09:00']
      ]
    }
  ];

  // 데모 시드용 응원 포스트잇
  var DEMO_SEED_NOTES = [
    { nickname: '느긋한토끼', body: '1주차부터 다들 화이팅! 나도 내일부터 다시 달려야지 💪', at: '2027-01-03T09:10:00+09:00' },
    { nickname: '역사탐험가', body: '필기 팁: 강의 끝나고 3줄 요약 꼭 적어 두면 머리에 잘 남아요 ✍️', at: '2027-01-04T20:30:00+09:00' },
    { nickname: '필기왕', body: '설연휴(2/6~2/9)엔 푹 쉬고 2/10에 다시 만나요!', at: '2027-01-17T21:40:00+09:00' },
    { nickname: '역사탐험가', body: '3주차 시작! 이번 주도 같이 달려요 📚', at: '2027-01-18T09:15:00+09:00' }
  ];

  function buildSeedRoom() {
    var room = { version: DEMO_VERSION, participants: [], checks: [], notes: [] };
    DEMO_SEED.forEach(function (s, pi) {
      var salt = sha256Hex('seed-salt-' + pi + '-' + s.nickname).slice(0, 24);
      var p = {
        id: 'demo-p' + (pi + 1), nickname: s.nickname, pw_salt: salt,
        pw_hash: demoPwHash(salt, s.pw), created_at: s.created
      };
      room.participants.push(p);
      s.checks.forEach(function (pair, ci) {
        var lec = LECTURE_INFO[pair[0] - 1];
        var lbl = shortYmd(kstYmd(Date.parse(pair[1])));
        var img = demoShotImage(lec, pi + ci, lbl);
        room.checks.push({
          id: 'demo-c' + (pi + 1) + '-' + pair[0], participant_id: p.id, lecture_no: pair[0],
          image_data: img.image_data, thumb_data: img.thumb_data,
          certified_at: pair[1], updated_at: pair[1]
        });
      });
    });
    DEMO_SEED_NOTES.forEach(function (sn, ni) {
      var owner = room.participants.filter(function (p) { return p.nickname === sn.nickname; })[0] || room.participants[0];
      if (!owner) return;
      room.notes.push({
        id: 'demo-n' + (ni + 1), participant_id: owner.id, body: sn.body, created_at: sn.at
      });
    });
    return room;
  }

  var demoStore = (function () {
    function loadRoom() {
      try {
        var raw = localStorage.getItem(KEYS.demoRoom);
        if (raw) {
          var r = JSON.parse(raw);
          if (r && r.version === DEMO_VERSION && Array.isArray(r.participants) && Array.isArray(r.checks)) {
            if (!Array.isArray(r.notes)) r.notes = [];
            return r;
          }
        }
      } catch (e) { /* 손상된 저장값은 새로 만든다 */ }
      var seeded = buildSeedRoom();
      saveRoom(seeded);
      return seeded;
    }
    function saveRoom(r) {
      try { localStorage.setItem(KEYS.demoRoom, JSON.stringify(r)); }
      catch (e) { console.warn('demo save failed', e); }
    }
    function findP(room, nickname) {
      for (var i = 0; i < room.participants.length; i++) {
        if (room.participants[i].nickname === nickname) return room.participants[i];
      }
      return null;
    }
    function authP(room, nickname, pw) {
      var p = findP(room, normNick(nickname));
      if (!p || p.pw_hash !== demoPwHash(p.pw_salt, String(pw == null ? '' : pw))) {
        throw new ApiError(400, '28000', '닉네임이나 개인 비밀번호가 맞지 않아요.');
      }
      return p;
    }
    function checksOf(room, pid) {
      return room.checks.filter(function (c) { return c.participant_id === pid; });
    }
    function noteJson(room, n) {
      var p = room.participants.filter(function (x) { return x.id === n.participant_id; })[0];
      return {
        id: n.id, participant_id: n.participant_id, nickname: p ? p.nickname : '', body: n.body,
        created_at: n.created_at, date_kst: kstYmd(parseTime(n.created_at))
      };
    }

    return {
      mode: 'demo',
      verifyPasscode: function (pass) {
        return Promise.resolve(sha256Hex(DEMO_PASS_SALT + String(pass == null ? '' : pass)) === DEMO_PASS_HASH);
      },
      listRoom: function () {
        try {
          var room = loadRoom();
          return Promise.resolve({
            server_now: new Date(demoNowMs()).toISOString(),
            participants: room.participants.map(function (p) {
              return {
                id: p.id, nickname: p.nickname, created_at: p.created_at, bypass: !!p.bypass,
                checks: checksOf(room, p.id).map(function (c) {
                  // 목록에는 사진을 싣지 않는다 — 가벼운 메타데이터만 (사진은 칸을 누를 때 한 장씩)
                  return {
                    lecture_no: c.lecture_no, certified_at: c.certified_at,
                    date_kst: kstYmd(Date.parse(c.certified_at)), updated_at: c.updated_at || c.certified_at
                  };
                })
              };
            })
          });
        } catch (err) { return Promise.reject(err); }
      },
      addParticipant: function (pass, nickname, pw) {
        try {
          var room = loadRoom();
          var nick = normNick(nickname);
          if (nick.length < 1 || nick.length > 12) throw new ApiError(400, null, '닉네임은 1~12자로 정해 주세요.');
          if (String(pw || '').length < 4) throw new ApiError(400, null, '개인 비밀번호는 4자 이상으로 정해 주세요.');
          if (findP(room, nick)) {
            throw new ApiError(400, null, '이미 같은 닉네임이 있어요. 다른 닉네임을 쓰거나, 이미 만든 닉네임이면 로그인해 주세요.');
          }
          var salt = randHex(24);
          var p = {
            id: demoUid(), nickname: nick, pw_salt: salt, pw_hash: demoPwHash(salt, String(pw)),
            created_at: new Date(demoNowMs()).toISOString()
          };
          room.participants.push(p);
          saveRoom(room);
          return Promise.resolve({ id: p.id, nickname: p.nickname, created_at: p.created_at });
        } catch (err) { return Promise.reject(err); }
      },
      login: function (pass, nickname, pw) {
        try {
          var room = loadRoom();
          var p = authP(room, nickname, pw);
          return Promise.resolve({ id: p.id, nickname: p.nickname });
        } catch (err) { return Promise.reject(err); }
      },
      getShot: function (pass, pid, lectureNo) {
        try {
          var room = loadRoom();
          var c = null;
          for (var i = 0; i < room.checks.length; i++) {
            if (room.checks[i].participant_id === pid && room.checks[i].lecture_no === lectureNo) { c = room.checks[i]; break; }
          }
          if (!c) throw new ApiError(404, null, '인증샷을 찾을 수 없어요.');
          var p = room.participants.filter(function (x) { return x.id === pid; })[0];
          return Promise.resolve({
            lecture_no: c.lecture_no, nickname: p ? p.nickname : '',
            certified_at: c.certified_at, date_kst: kstYmd(Date.parse(c.certified_at)),
            updated_at: c.updated_at || c.certified_at,
            image_data: c.image_data
          });
        } catch (err) { return Promise.reject(err); }
      },
      uploadShot: function (pass, nickname, pw, lectureNo, image, thumb) {
        try {
          var room = loadRoom();
          var p = authP(room, nickname, pw);
          if (!(lectureNo >= 1 && lectureNo <= 49)) throw new ApiError(400, null, '강좌 번호가 올바르지 않아요.');
          var ev = evaluateParticipant(checksOf(room, p.id), demoNowMs());
          if (ev.locked && !p.bypass) throw new ApiError(400, null, '완강 실패로 잠긴 계정이라 더는 인증할 수 없어요.');
          if (String(image).length > LIMITS.imageChars) throw new ApiError(400, null, '사진이 너무 커요. 조금 더 작게 줄여 주세요.');
          if (String(thumb).length > LIMITS.thumbChars) throw new ApiError(400, null, '썸네일이 너무 커요.');
          var nowIso = new Date(demoNowMs()).toISOString();
          var existing = null;
          for (var i = 0; i < room.checks.length; i++) {
            if (room.checks[i].participant_id === p.id && room.checks[i].lecture_no === lectureNo) { existing = room.checks[i]; break; }
          }
          if (existing) {
            existing.image_data = image; existing.thumb_data = thumb; existing.updated_at = nowIso;
          } else {
            existing = {
              id: demoUid(), participant_id: p.id, lecture_no: lectureNo,
              image_data: image, thumb_data: thumb, certified_at: nowIso, updated_at: nowIso
            };
            room.checks.push(existing);
          }
          saveRoom(room);
          return Promise.resolve({
            lecture_no: lectureNo, certified_at: existing.certified_at,
            date_kst: kstYmd(Date.parse(existing.certified_at)), replaced: !!existing.updated_at && existing.certified_at !== existing.updated_at
          });
        } catch (err) { return Promise.reject(err); }
      },
      deleteShot: function (pass, nickname, pw, lectureNo) {
        try {
          var room = loadRoom();
          var p = authP(room, nickname, pw);
          var ev = evaluateParticipant(checksOf(room, p.id), demoNowMs());
          if (ev.locked && !p.bypass) throw new ApiError(400, null, '완강 실패로 잠긴 계정이라 인증샷을 바꿀 수 없어요.');
          var before = room.checks.length;
          room.checks = room.checks.filter(function (c) { return !(c.participant_id === p.id && c.lecture_no === lectureNo); });
          saveRoom(room);
          return Promise.resolve({ deleted: room.checks.length < before });
        } catch (err) { return Promise.reject(err); }
      },
      /* ---------- 메세지 (잠긴 닉네임도 읽기·쓰기 가능) ---------- */
      listNotes: function () {
        try {
          var room = loadRoom();
          var list = (room.notes || []).slice().sort(function (a, b) {
            return (parseTime(b.created_at) || 0) - (parseTime(a.created_at) || 0);
          });
          return Promise.resolve({
            server_now: new Date(demoNowMs()).toISOString(),
            notes: list.map(function (n) { return noteJson(room, n); })
          });
        } catch (err) { return Promise.reject(err); }
      },
      addNote: function (pass, nickname, pw, body) {
        try {
          var room = loadRoom();
          var p = authP(room, nickname, pw);
          var text = String(body == null ? '' : body).trim().replace(/\s+/g, ' ');
          if (text.length < 1 || text.length > 120) {
            throw new ApiError(400, null, '메세지는 1~120자로 적어 주세요.');
          }
          var n = { id: demoUid(), participant_id: p.id, body: text, created_at: new Date(demoNowMs()).toISOString() };
          room.notes = (room.notes || []).concat([n]);
          saveRoom(room);
          return Promise.resolve(noteJson(room, n));
        } catch (err) { return Promise.reject(err); }
      },
      deleteNote: function (pass, nickname, pw, noteId) {
        try {
          var room = loadRoom();
          var p = authP(room, nickname, pw);
          var before = (room.notes || []).length;
          room.notes = (room.notes || []).filter(function (n) {
            return !(n.id === noteId && n.participant_id === p.id);
          });
          saveRoom(room);
          return Promise.resolve({ deleted: (room.notes || []).length < before });
        } catch (err) { return Promise.reject(err); }
      },
      /* ---------- 관리자 (데모) ---------- */
      adminLogin: function (pass, adminPw) {
        try {
          return Promise.resolve(sha256Hex(DEMO_ADMIN_SALT + String(adminPw == null ? '' : adminPw)) === DEMO_ADMIN_HASH);
        } catch (err) { return Promise.reject(err); }
      },
      adminToggleUnlock: function (pass, adminPw, pid, bypass) {
        try {
          if (sha256Hex(DEMO_ADMIN_SALT + String(adminPw == null ? '' : adminPw)) !== DEMO_ADMIN_HASH) {
            throw new ApiError(400, '28000', '관리자 비밀번호가 맞지 않아요.');
          }
          var room = loadRoom();
          var p = room.participants.filter(function (x) { return x.id === pid; })[0];
          if (!p) throw new ApiError(404, null, '참여자를 찾을 수 없어요.');
          p.bypass = !!bypass;
          saveRoom(room);
          return Promise.resolve({ id: p.id, nickname: p.nickname, bypass_lock: !!p.bypass });
        } catch (err) { return Promise.reject(err); }
      },
      adminResetPw: function (pass, adminPw, pid, newPw) {
        try {
          if (sha256Hex(DEMO_ADMIN_SALT + String(adminPw == null ? '' : adminPw)) !== DEMO_ADMIN_HASH) {
            throw new ApiError(400, '28000', '관리자 비밀번호가 맞지 않아요.');
          }
          var pw = String(newPw == null ? '' : newPw);
          if (pw.length < 4 || pw.length > 40) throw new ApiError(400, null, '개인 비밀번호는 4자 이상 40자 이하로 정해 주세요.');
          var room = loadRoom();
          var p = room.participants.filter(function (x) { return x.id === pid; })[0];
          if (!p) throw new ApiError(404, null, '참여자를 찾을 수 없어요.');
          p.pw_salt = randHex(24);
          p.pw_hash = demoPwHash(p.pw_salt, pw);
          saveRoom(room);
          return Promise.resolve({ id: p.id, nickname: p.nickname, updated: true });
        } catch (err) { return Promise.reject(err); }
      },
      adminDeleteParticipant: function (pass, adminPw, pid) {
        try {
          if (sha256Hex(DEMO_ADMIN_SALT + String(adminPw == null ? '' : adminPw)) !== DEMO_ADMIN_HASH) {
            throw new ApiError(400, '28000', '관리자 비밀번호가 맞지 않아요.');
          }
          var room = loadRoom();
          var before = room.participants.length;
          room.participants = room.participants.filter(function (x) { return x.id !== pid; });
          room.checks = room.checks.filter(function (c) { return c.participant_id !== pid; });
          room.notes = (room.notes || []).filter(function (n) { return n.participant_id !== pid; });
          saveRoom(room);
          return Promise.resolve({ deleted: room.participants.length < before });
        } catch (err) { return Promise.reject(err); }
      },
      adminDeleteNote: function (pass, adminPw, noteId) {
        try {
          if (sha256Hex(DEMO_ADMIN_SALT + String(adminPw == null ? '' : adminPw)) !== DEMO_ADMIN_HASH) {
            throw new ApiError(400, '28000', '관리자 비밀번호가 맞지 않아요.');
          }
          var room = loadRoom();
          var before = (room.notes || []).length;
          room.notes = (room.notes || []).filter(function (n) { return n.id !== noteId; });
          saveRoom(room);
          return Promise.resolve({ deleted: (room.notes || []).length < before });
        } catch (err) { return Promise.reject(err); }
      }
    };
  })();

  function store() { return isRemote() ? remoteStore : demoStore; }

  /* ==========================================================================
     7. 상태
     ========================================================================== */
  var state = {
    pass: '',
    me: null,     // { id, nickname, pw }
    room: null,   // { server_now, participants: [...] }
    notes: [],    // [{ id, participant_id, nickname, body, created_at, date_kst }]
    notesOpen: false,
    pendingNoteDelete: null,
    adminPw: null,
    nowMs: Date.now(),
    busy: false,
    pendingLecture: null
  };

  var view = { pid: null, lectureNo: null, shot: null, confirm: false, loadToken: 0 };

  /* ==========================================================================
     8. DOM 도우미
     ========================================================================== */
  function $(id) { return document.getElementById(id); }

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }

  var ICON_PLUS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 13l4 4L19 7"/></svg>';

  var toastTimer = null;
  function toast(msg, kind, duration) {
    var t = $('toast');
    t.textContent = msg;
    t.className = 'toast show' + (kind && kind !== 'info' ? ' ' + kind : '');
    if (toastTimer) { clearTimeout(toastTimer); toastTimer = null; }
    if (duration !== 0) {
      toastTimer = setTimeout(function () { t.className = 'toast'; }, duration || 2600);
    }
  }

  function setText(id, s) { $(id).textContent = s || ''; }

  function setBusy(on, btnId, label) {
    state.busy = !!on;
    if (btnId) {
      var b = $(btnId);
      if (b) {
        if (on) {
          b.dataset.label = b.textContent;
          b.textContent = label || '처리 중…';
          b.disabled = true;
        } else {
          if (b.dataset.label) b.textContent = b.dataset.label;
          b.disabled = false;
        }
      }
    }
  }

  /* ==========================================================================
     9. 렌더링
     ========================================================================== */
  function participants() { return (state.room && state.room.participants) || []; }

  function findParticipant(id) {
    var ps = participants();
    for (var i = 0; i < ps.length; i++) if (ps[i].id === id) return ps[i];
    return null;
  }

  function myParticipant() { return state.me ? findParticipant(state.me.id) : null; }

  /* 정렬: 로그인한 '내 닉네임'이 강좌명 바로 옆 맨 앞 열, 나머지는 참여 순서 */
  function orderedParticipants() {
    var meId = state.me && state.me.id;
    return participants().slice().sort(function (a, b) {
      if (a.id === meId) return -1;
      if (b.id === meId) return 1;
      var ta = parseTime(a.created_at) || 0;
      var tb = parseTime(b.created_at) || 0;
      if (ta !== tb) return ta - tb;
      return String(a.nickname).localeCompare(String(b.nickname), 'ko');
    });
  }

  function evalOfParticipant(p) {
    var ev = evaluateParticipant(p.checks, state.nowMs);
    ev.rawLocked = ev.locked;
    ev.rawFailedWeek = ev.failedWeek;
    ev.bypassed = !!(p.bypass && ev.locked);
    if (p.bypass) { ev.locked = false; ev.failedWeek = null; }
    return ev;
  }
  function isParticipantLocked(p) { return !!p && evalOfParticipant(p).locked; }

  function renderStatus() {
    // 상단 헤더 안 '내 현황' 알약만 갱신한다.
    // (예전 상태 바의 주차 안내 줄·범례는 삭제 — 주차 정보는 표의 주차 띠에 그대로 있음)
    var my = $('myStatus');
    var mp = myParticipant();
    if (!mp) { my.hidden = true; my.textContent = ''; my.removeAttribute('title'); return; }
    var nowMs = state.nowMs;
    var firstStart = WEEK_WINDOWS[0].startMs;
    var ev = evalOfParticipant(mp);
    my.hidden = false;
    my.className = 'my-status';
    my.textContent = '';
    if (ev.bypassed) {
      my.classList.add('pass');
      my.appendChild(document.createTextNode('관리자 잠금 해제(예외 통과) · 원래 '));
      my.appendChild(el('b', null, ev.rawFailedWeek + '주차'));
      my.appendChild(document.createTextNode(' 기준 미달이지만 관리자가 풀어 주었어요'));
    } else if (ev.locked) {
      my.classList.add('fail');
      var fw = WEEKS[ev.failedWeek - 1];
      my.appendChild(document.createTextNode('완강 실패 · '));
      my.appendChild(el('b', null, ev.failedWeek + '주차'));
      my.appendChild(document.createTextNode(' 기준(' + weekRuleText(fw) + ')을 못 채워 잠겼어요'));
    } else if (ev.currentWeekNo == null) {
      my.classList.add('pass');
      my.appendChild(document.createTextNode(ev.total >= 49 ? '완강! ' : '모든 주차 통과 · '));
      my.appendChild(el('b', null, ev.total + '/49강'));
      my.appendChild(document.createTextNode(' 인증'));
    } else if (nowMs < firstStart) {
      my.appendChild(document.createTextNode('개강 전 · 미리 인증 '));
      my.appendChild(el('b', null, ev.total + '강'));
      my.appendChild(document.createTextNode(' · 1주차 목표 9강'));
    } else {
      var cw = ev.weeks[ev.currentWeekNo - 1];
      var need = cw.minCount;
      var passNow = weekPassed(cw, cw.inWeek, cw.cum);
      if (passNow) {
        my.classList.add('pass');
        my.appendChild(document.createTextNode('이번 주 통과 기준 충족 ✓ · '));
        if (need != null) {
          my.appendChild(document.createTextNode('이번 주 '));
          my.appendChild(el('b', null, cw.inWeek + '/' + need + '회'));
          my.appendChild(document.createTextNode(' · '));
        }
        my.appendChild(document.createTextNode('누적 '));
        my.appendChild(el('b', null, cw.cum + '/' + cw.goal + '강'));
      } else if (need != null) {
        my.classList.add('warn');
        my.appendChild(document.createTextNode(cw.no + '주차 · 이번 주 '));
        my.appendChild(el('b', null, cw.inWeek + '/' + need + '회'));
        my.appendChild(document.createTextNode(' · 누적 '));
        my.appendChild(el('b', null, cw.cum + '/' + cw.goal + '강'));
        my.appendChild(document.createTextNode(' — 이번 주 ' + Math.max(0, need - cw.inWeek) + '회 더 또는 누적 ' + Math.max(0, cw.goal - cw.cum) + '강 더'));
      } else {
        my.classList.add('warn');
        my.appendChild(document.createTextNode(cw.no + '주차 · 누적 '));
        my.appendChild(el('b', null, cw.cum + '/' + cw.goal + '강'));
        my.appendChild(document.createTextNode(' — 최종 완강까지 ' + Math.max(0, cw.goal - cw.cum) + '강 더'));
      }
    }
    my.title = my.textContent;
  }

  function buildCell(p, n, meta, meId) {
    var isMe = p.id === meId;
    var locked = meta[p.id].ev.locked;
    var chk = meta[p.id].map[n];
    var td = el('td', 'cell' + (isMe ? ' me-col' : '') + (locked ? ' locked-col' : ''));
    td.dataset.pid = p.id;
    td.dataset.lecture = n;

    if (chk) {
      // 사진은 표에 그리지 않는다 — 단색 완료 칸 위에 ✓ 와 인증 날짜만. 누르면 원본 사진 크게 보기 모달(온디맨드).
      var ms = parseTime(chk.certified_at);
      var lbl = shortYmd(kstYmd(ms));
      var btn = el('button', 'shot done');
      btn.type = 'button';
      btn.dataset.pid = p.id;
      btn.dataset.lecture = n;
      btn.dataset.kind = 'view';
      var ck = el('span', 'shot-check');
      ck.innerHTML = ICON_CHECK;
      ck.setAttribute('aria-hidden', 'true');
      btn.appendChild(ck);
      btn.appendChild(el('span', 'shot-date', lbl));
      btn.title = p.nickname + ' · ' + n + '강 · ' + lbl + ' 인증 · 눌러서 크게 보기';
      btn.setAttribute('aria-label', p.nickname + ' ' + n + '강 인증 완료 · ' + lbl + ' 인증 · 눌러서 사진 크게 보기');
      td.appendChild(btn);
    } else if (isMe && !locked) {
      var add = el('button', 'shot empty');
      add.type = 'button';
      add.dataset.pid = p.id;
      add.dataset.lecture = n;
      add.dataset.kind = 'add';
      add.innerHTML = ICON_PLUS;
      add.title = n + '강 인증샷 올리기';
      add.setAttribute('aria-label', n + '강 인증샷 올리기');
      td.appendChild(add);
    } else {
      td.classList.add('blank');
    }
    return td;
  }

  function renderGrid() {
    var table = $('grid');
    var list = orderedParticipants();
    var meId = state.me && state.me.id;
    table.textContent = '';
    $('emptyRoom').hidden = list.length > 0;
    table.hidden = list.length === 0;
    if (!list.length) return;

    var meta = {};
    list.forEach(function (p) {
      var m = {};
      (p.checks || []).forEach(function (c) { m[c.lecture_no] = c; });
      meta[p.id] = { ev: evalOfParticipant(p), map: m };
    });

    // 열 폭 고정(왼쪽 날짜·강좌 열 + 닉네임 열 + 남는 폭을 흡수하는 빈 칸)
    var colgroup = el('colgroup');
    colgroup.appendChild(el('col', 'col-lecture'));
    list.forEach(function () { colgroup.appendChild(el('col', 'col-p')); });
    colgroup.appendChild(el('col', 'col-fill'));
    table.appendChild(colgroup);

    var thead = el('thead');
    var htr = el('tr');

    var corner = el('th', 'corner');
    corner.scope = 'col';
    corner.title = '칸을 눌러 인증샷 등록 · 완료된 칸(✓)을 누르면 사진 크게 보기 · 내 칸은 맨 앞에';
    corner.appendChild(el('span', 'corner-top', '날짜 · 강좌 ↓ (49강)'));
    var cm = el('span', 'corner-main');
    cm.appendChild(document.createTextNode('닉네임 '));
    cm.appendChild(el('span', 'arrow', '→'));
    corner.appendChild(cm);
    var dReset = el('button', 'link demo-reset', '데모 초기화');
    dReset.id = 'demoReset';
    dReset.type = 'button';
    dReset.hidden = isRemote();
    corner.appendChild(dReset);
    htr.appendChild(corner);

    list.forEach(function (p) {
      var isMe = p.id === meId;
      var ev = meta[p.id].ev;
      var th = el('th', 'phead' + (isMe ? ' me' : ''));
      th.scope = 'col';
      th.dataset.pid = p.id;

      var nameLine = el('div', 'pname');
      if (isMe) nameLine.appendChild(el('span', 'me-tag', '나'));
      nameLine.appendChild(document.createTextNode(p.nickname));
      nameLine.title = p.nickname;
      th.appendChild(nameLine);

      var cnt = (p.checks || []).length;
      th.appendChild(el('span', 'pprog-num', cnt + '/49'));
      var bar = el('span', 'pprog-bar');
      var fill = el('i');
      fill.style.width = Math.min(100, Math.round(cnt / 49 * 100)) + '%';
      bar.appendChild(fill);
      th.appendChild(bar);

      if (ev.bypassed) th.appendChild(el('span', 'pbadge bypass', '잠금 해제'));
      else if (ev.locked) th.appendChild(el('span', 'pbadge fail', '완강 실패'));
      else if (cnt >= 49) th.appendChild(el('span', 'pbadge done', '완강'));

      th.setAttribute('aria-label', p.nickname + ' · ' + cnt + '/49강' + (ev.locked ? ' · 완강 실패' : (ev.bypassed ? ' · 관리자 잠금 해제' : '')));
      htr.appendChild(th);
    });
    var fillHead = el('th', 'fill-head');
    fillHead.setAttribute('aria-hidden', 'true');
    htr.appendChild(fillHead);
    thead.appendChild(htr);
    table.appendChild(thead);

    var tbody = el('tbody');
    WEEKS.forEach(function (w) {
      var band = el('tr', 'week-band w' + w.no);
      var bl = el('td', 'band-label', w.no + '주차');
      band.appendChild(bl);
      var bi = el('td', 'band-info');
      bi.colSpan = list.length + 1;
      bi.appendChild(document.createTextNode(weekRangeLabel(w)));
      if (w.note) bi.appendChild(el('span', 'band-note', w.note));
      bi.appendChild(el('span', 'band-goal', weekRuleText(w) + ' · 마감 ' + weekDeadlineLabel(w)));
      band.appendChild(bi);
      tbody.appendChild(band);

      for (var n = w.from; n <= w.to; n++) {
        var info = LECTURE_INFO[n - 1];
        var row = el('tr', 'lecture-row');
        row.dataset.lecture = n;

        var lth = el('th', 'lecture');
        lth.scope = 'row';
        lth.title = n + '강 · ' + info.titleWithTime;
        var top = el('div', 'lec-top');
        top.appendChild(el('span', 'lec-date', shortYmd(info.ymd)));
        var dowCls = info.dow === 0 ? ' sun' : (info.dow === 6 ? ' sat' : '');
        top.appendChild(el('span', 'lec-dow' + dowCls, DOW[info.dow]));
        top.appendChild(el('span', 'lec-week', w.no + '주차'));
        lth.appendChild(top);
        var main = el('div', 'lec-main');
        main.appendChild(el('span', 'lec-num', n + '강'));
        var titleEl = el('span', 'lec-title');
        titleEl.appendChild(document.createTextNode(info.title + ' '));
        titleEl.appendChild(el('span', 'lec-dur', '(' + info.minutes + '분)'));
        main.appendChild(titleEl);
        lth.appendChild(main);
        row.appendChild(lth);

        for (var j = 0; j < list.length; j++) {
          row.appendChild(buildCell(list[j], n, meta, meId));
        }
        var fillCell = el('td', 'fill-cell');
        fillCell.setAttribute('aria-hidden', 'true');
        row.appendChild(fillCell);
        tbody.appendChild(row);
      }
    });
    table.appendChild(tbody);
  }

  function renderAll() {
    renderStatus();
    renderGrid();
    renderNotes();
    var btn = $('btnMe');
    if (state.me) {
      btn.textContent = '나 · ' + state.me.nickname;
      btn.classList.add('on');
    } else {
      btn.textContent = '내 닉네임';
      btn.classList.remove('on');
    }
    $('demoReset').hidden = isRemote();
  }

  function refreshRoom() {
    if (!state.pass) return Promise.resolve();
    var st = store();
    return Promise.all([st.listRoom(state.pass), st.listNotes(state.pass)]).then(function (res) {
      var room = res[0] || { participants: [] };
      var notesRes = res[1] || {};
      state.room = room;
      state.notes = Array.isArray(notesRes.notes) ? notesRes.notes : [];
      var t = room && room.server_now ? parseTime(room.server_now) : NaN;
      state.nowMs = isFinite(t) ? t : Date.now();

      if (state.me && !state.room.participants.some(function (p) { return p.id === state.me.id; })) {
        var byName = state.room.participants.filter(function (p) { return p.nickname === state.me.nickname; })[0];
        if (byName) {
          state.me.id = byName.id;
          sessionStorage.setItem(KEYS.me, JSON.stringify(state.me));
        } else {
          setMe(null);
        }
      }
      renderAll();
    }).catch(function (err) {
      if (isRoomPassError(err)) {
        lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.');
        return;
      }
      throw err;
    });
  }

  /* ==========================================================================
     9-2. 메세지 보드
          · 보기: 공용 비밀번호만 통과하면 누구나 (완강 실패로 잠긴 닉네임도 읽기 가능)
          · 쓰기/지우기: 내 닉네임 + 개인 비밀번호로 로그인한 상태에서, 본인이 쓴 메세지만
     ========================================================================== */
  var NOTE_COLORS = ['#fff3b0', '#ffd9cc', '#d8f0e0', '#dbe7fb', '#ece2fb', '#fbe0ee'];

  function noteColor(id) {
    var s = String(id || '');
    var h = 0;
    for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 9973;
    return NOTE_COLORS[h % NOTE_COLORS.length];
  }

  /* 알림봇 — 서버 시간(server_now)과 주차 일정만으로 오늘의 안내 1건을 만든다 (DB 수정 없음) */
  function botNotice(nowMs) {
    if (!isFinite(nowMs)) return null;
    var firstStart = WEEK_WINDOWS[0].startMs;
    var lastDeadline = WEEK_WINDOWS[WEEK_WINDOWS.length - 1].deadlineMs;
    var today = kstYmd(nowMs);

    if (nowMs < firstStart) {
      var dleft = Math.ceil((firstStart - nowMs) / 86400000);
      return {
        tone: 'ready', tag: '개강 전',
        text: '2027년 1월 2일(토) 1강 개강까지 D-' + dleft + '! 개강 전 미리 인증도 인정돼요.'
      };
    }
    if (nowMs > lastDeadline) {
      return { tone: 'end', tag: '과정 종료', text: '49강 과정이 마감됐어요. 함께 완강해 주셔서 고마워요!' };
    }

    // 1) 마감 임박 — 12시간 전~마감(당일), 36시간 전~12시간 전(하루 전)
    for (var i = 0; i < WEEKS.length; i++) {
      var w = WEEKS[i];
      var dl = Date.parse(w.deadline);
      var left = dl - nowMs;
      if (left <= 0) continue;
      if (left <= 12 * 3600000) {
        return {
          tone: 'soon', tag: '마감 임박',
          text: '⏰ 오늘 23:59 ' + w.no + '주차 인증 마감까지 ' + humanLeft(left) + ' 남았어요! 못 채우면 완강 실패로 잠겨요.'
        };
      }
      if (left <= 36 * 3600000) {
        var dlYmd = kstYmd(dl);
        var when = dlYmd === ymdAddDays(today, 1) ? '내일' : '오늘';
        return {
          tone: 'warn', tag: '마감 하루 전',
          text: when + '(' + DOW[ymdDow(dlYmd)] + ') 23:59 ' + w.no + '주차 인증 마감! 지금 기준 체크해 보세요.'
        };
      }
    }

    // 2) 주차 시작일(표에 보이는 그 주 첫 날, KST 00:00~23:59)
    for (var j = 0; j < WEEKS.length; j++) {
      var w2 = WEEKS[j];
      if (w2.start !== today) continue;
      if (w2.minCount == null) {
        return {
          tone: 'start', tag: w2.no + '주차 시작',
          text: w2.no + '주차(마지막 주) 시작! ' + shortYmd(w2.end) + '(' + DOW[ymdDow(w2.end)] + ')까지 누적 ' + w2.goal + '강 완강이 목표예요.'
        };
      }
      return {
        tone: 'start', tag: w2.no + '주차 시작',
        text: w2.no + '주차 시작! 이번 주 ' + w2.minCount + '회↑ 또는 누적 ' + w2.goal + '강 목표예요.'
      };
    }
    return null;
  }

  function renderNotes() {
    var notes = state.notes || [];
    $('notesCount').textContent = String(notes.length);
    var peek = $('notesPeek');
    var bot = botNotice(state.nowMs);
    if (notes.length) {
      var latest = notes[0];
      var body = String(latest.body || '').replace(/\s+/g, ' ');
      peek.textContent = '“' + body.slice(0, 40) + (body.length > 40 ? '…' : '') + '” — ' + latest.nickname;
    } else if (bot) {
      peek.textContent = '🤖 ' + bot.text;
    } else {
      peek.textContent = '';
    }
    var open = !!state.notesOpen;
    $('notesBody').hidden = !open;
    $('notesToggle').setAttribute('aria-expanded', open ? 'true' : 'false');
    var toggleLabel = $('notesToggleLabel');
    if (toggleLabel) toggleLabel.textContent = open ? '접기' : '펼치기';
    $('notesPanel').classList.toggle('open', open);
    if (open) {
      renderNoteForm();
      renderNoteGrid();
    }
  }

  function renderNoteForm() {
    var wrap = $('notesFormWrap');
    wrap.textContent = '';
    if (!state.me) {
      wrap.className = 'notes-form-wrap guest';
      wrap.appendChild(el('p', 'note-login-hint', '닉네임으로 로그인하면 메세지를 남기고, 내가 쓴 메세지를 지울 수 있어요.'));
      var loginBtn = el('button', 'btn', '내 닉네임 로그인');
      loginBtn.type = 'button';
      loginBtn.id = 'noteLoginBtn';
      loginBtn.addEventListener('click', openMeModal);
      wrap.appendChild(loginBtn);
      return;
    }
    wrap.className = 'notes-form-wrap';
    var form = el('form', 'note-form');
    form.id = 'noteForm';
    form.noValidate = true;
    var row = el('div', 'note-form-row');
    var ta = el('textarea', 'note-input');
    ta.id = 'noteInput';
    ta.maxLength = 120;
    ta.rows = 1;
    ta.placeholder = '메세지 (120자까지)';
    ta.setAttribute('aria-label', '메세지 내용');
    var send = el('button', 'btn primary', '남기기');
    send.type = 'submit';
    send.id = 'noteSubmit';
    row.appendChild(ta);
    row.appendChild(send);
    var meta = el('div', 'note-form-meta');
    var cnt = el('span', 'note-count', '0/120');
    cnt.id = 'noteCount';
    var as = el('span', 'note-as', state.me.nickname + ' 님으로 남겨요');
    meta.appendChild(cnt);
    meta.appendChild(as);
    var errBox = el('p', 'form-error note-error');
    errBox.id = 'noteError';
    form.appendChild(row);
    form.appendChild(meta);
    form.appendChild(errBox);
    ta.addEventListener('input', function () { cnt.textContent = ta.value.length + '/120'; });
    ta.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        submitNote(ta.value);
      }
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitNote(ta.value);
    });
    wrap.appendChild(form);
  }

  function submitNote(raw) {
    var errBox = $('noteError');
    if (errBox) errBox.textContent = '';
    if (!state.me) { openMeModal(); return; }
    var text = String(raw == null ? '' : raw).trim().replace(/\s+/g, ' ');
    if (!text) {
      if (errBox) errBox.textContent = '메세지를 적어 주세요.';
      return;
    }
    if (text.length > 120) {
      if (errBox) errBox.textContent = '메세지는 120자까지 적을 수 있어요.';
      return;
    }
    var btn = $('noteSubmit');
    if (btn) { btn.disabled = true; btn.textContent = '남기는 중…'; }
    store().addNote(state.pass, state.me.nickname, state.me.pw, text).then(function (note) {
      if (note && note.id) {
        state.notes = [note].concat((state.notes || []).filter(function (n) { return n.id !== note.id; }));
      }
      state.pendingNoteDelete = null;
      state.notesOpen = true;
      renderNotes();
      toast('메세지를 남겼어요.', 'ok');
      return refreshRoom().catch(function () { /* 표시 유지 */ });
    }).catch(function (err) {
      if (isRoomPassError(err)) {
        lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.');
        return;
      }
      var msg = errMessage(err, '메세지를 남기지 못했어요. 잠시 뒤 다시 시도해 주세요.');
      if (errBox && document.body.contains(errBox)) errBox.textContent = msg;
      else toast(msg, 'error', 3600);
    });
  }

  function askDeleteNote(id) {
    state.pendingNoteDelete = id;
    renderNoteGrid();
  }
  function cancelDeleteNote() {
    state.pendingNoteDelete = null;
    renderNoteGrid();
  }
  function doDeleteNote(id) {
    if (!state.me) return;
    store().deleteNote(state.pass, state.me.nickname, state.me.pw, id).then(function () {
      state.pendingNoteDelete = null;
      state.notes = (state.notes || []).filter(function (n) { return n.id !== id; });
      renderNotes();
      toast('메세지를 지웠어요.');
      return refreshRoom().catch(function () { /* 표시 유지 */ });
    }).catch(function (err) {
      if (isRoomPassError(err)) {
        lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.');
        return;
      }
      toast(errMessage(err, '메세지를 지우지 못했어요. 잠시 뒤 다시 시도해 주세요.'), 'error', 3600);
    });
  }

  function buildBotCard(bot) {
    var card = el('article', 'note-card bot ' + (bot.tone || 'start'));
    card.dataset.bot = '1';
    card.title = bot.text;
    var head = el('div', 'bot-head');
    head.appendChild(el('span', 'bot-badge', '🤖 알림봇'));
    head.appendChild(el('span', 'bot-tag', bot.tag));
    card.appendChild(head);
    card.appendChild(el('p', 'note-body', bot.text));
    card.addEventListener('click', function () { card.classList.toggle('expanded'); });
    return card;
  }

  function renderNoteGrid() {
    var grid = $('notesGrid');
    grid.textContent = '';
    var notes = state.notes || [];
    var bot = botNotice(state.nowMs);
    if (!notes.length && !bot) {
      // 메세지도 알림봇 안내도 없을 때는 빈 목록 영역을 아예 접어 세로 공간을 차지하지 않게 한다
      grid.hidden = true;
      return;
    }
    grid.hidden = false;
    if (bot) grid.appendChild(buildBotCard(bot));
    var meId = state.me && state.me.id;
    notes.forEach(function (n, idx) {
      var mine = !!(meId && n.participant_id === meId);
      var card = el('article', 'note-card' + (mine ? ' mine' : ''));
      card.dataset.noteId = n.id;
      card.style.background = noteColor(n.id);
      card.style.setProperty('--tilt', (((idx % 3) - 1) * 0.9) + 'deg');
      card.title = n.body;
      card.addEventListener('click', function (e) {
        if (e.target && e.target.closest && e.target.closest('button')) return;
        card.classList.toggle('expanded');
      });
      var tape = el('span', 'note-tape');
      tape.setAttribute('aria-hidden', 'true');
      card.appendChild(tape);
      card.appendChild(el('p', 'note-body', n.body));
      var foot = el('div', 'note-foot');
      foot.appendChild(el('span', 'note-by', n.nickname));
      var ms = parseTime(n.created_at);
      var dateEl = el('span', 'note-date', shortYmd(kstYmd(ms)));
      dateEl.title = kstDateTime(ms) + ' 작성';
      foot.appendChild(dateEl);
      card.appendChild(foot);
      if (mine) {
        var del = el('button', 'note-del', '×');
        del.type = 'button';
        del.title = '내 메세지 지우기';
        del.setAttribute('aria-label', '내 메세지 지우기');
        del.addEventListener('click', function () { askDeleteNote(n.id); });
        card.appendChild(del);
        if (state.pendingNoteDelete === n.id) {
          var conf = el('div', 'note-confirm');
          conf.appendChild(el('span', null, '지울까요?'));
          var yes = el('button', 'note-mini danger', '지우기');
          yes.type = 'button';
          yes.addEventListener('click', function () { doDeleteNote(n.id); });
          var no = el('button', 'note-mini', '취소');
          no.type = 'button';
          no.addEventListener('click', cancelDeleteNote);
          conf.appendChild(yes);
          conf.appendChild(no);
          card.appendChild(conf);
        }
      }
      grid.appendChild(card);
    });
  }

  /* ==========================================================================
     10. 잠금 화면 · 로그인 상태
     ========================================================================== */
  var lockBusy = false;

  function showLock(msg) {
    $('app').hidden = true;
    $('lockScreen').hidden = false;
    $('lockError').textContent = msg || '';
    setTimeout(function () { try { $('lockPass').focus(); } catch (e) { /* ignore */ } }, 40);
  }

  function readAutoMe() {
    try {
      var a = JSON.parse(localStorage.getItem(KEYS.autoMe) || 'null');
      if (a && typeof a.nickname === 'string' && typeof a.pw === 'string' && a.nickname) return a;
    } catch (e) { /* ignore */ }
    return null;
  }
  function writeAutoMe(me) {
    try {
      if (me && me.nickname && typeof me.pw === 'string') {
        localStorage.setItem(KEYS.autoMe, JSON.stringify({ nickname: me.nickname, pw: me.pw }));
      } else {
        localStorage.removeItem(KEYS.autoMe);
      }
    } catch (e) { /* ignore */ }
  }

  function lockOut(msg) {
    localStorage.removeItem(KEYS.unlocked);
    localStorage.removeItem(KEYS.pass);
    writeAutoMe(null);                 // 저장된 자동 로그인(닉네임·개인 비번)도 함께 삭제
    try { sessionStorage.removeItem(KEYS.me); } catch (e) { /* ignore */ }
    state.me = null;
    state.room = null;
    state.notes = [];
    state.pendingNoteDelete = null;
    state.pass = '';
    closeModal();
    showLock(msg);
  }

  function onLockSubmit(e) {
    if (e) e.preventDefault();
    if (lockBusy) return;
    var inp = $('lockPass');
    var pass = String(inp.value || '').trim();
    var errBox = $('lockError');
    if (!pass) {
      errBox.textContent = '공용 비밀번호를 입력해 주세요.';
      inp.focus();
      return;
    }
    lockBusy = true;
    var btn = $('lockBtn');
    btn.disabled = true;
    btn.textContent = '확인 중…';
    errBox.textContent = '';

    store().verifyPasscode(pass).then(function (ok) {
      lockBusy = false;
      btn.disabled = false;
      btn.textContent = '입장하기';
      if (!ok) {
        errBox.textContent = '공용 비밀번호가 맞지 않아요.';
        var card = $('lockCard');
        card.classList.remove('shake');
        void card.offsetWidth;
        card.classList.add('shake');
        try { inp.select(); } catch (e2) { /* ignore */ }
        return;
      }
      state.pass = pass;
      try {
        localStorage.setItem(KEYS.pass, pass);
        localStorage.setItem(KEYS.unlocked, '1');
      } catch (e3) { /* 저장 실패해도 이번 세션은 동작 */ }
      inp.value = '';
      enterApp();
    }).catch(function (err) {
      lockBusy = false;
      btn.disabled = false;
      btn.textContent = '입장하기';
      errBox.textContent = errMessage(err, '지금은 확인할 수 없어요. 잠시 뒤 다시 시도해 주세요.');
    });
  }

  function enterApp() {
    $('lockScreen').hidden = true;
    $('app').hidden = false;
    // 저장된 자동 로그인(닉네임·개인 비번)이 있으면 서버 RPC(hc_login_participant)로 검증해 세션을 복원한다
    var cred = (state.me && typeof state.me.pw === 'string' && state.me.nickname)
      ? { nickname: state.me.nickname, pw: state.me.pw }
      : readAutoMe();
    if (!cred) {
      return refreshRoom().catch(function (err) {
        if (isRoomPassError(err)) { lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.'); return; }
        toast(errMessage(err, '목록을 불러오지 못했어요. 새로고침을 눌러 보세요.'), 'error', 3800);
      });
    }
    return store().login(state.pass, cred.nickname, cred.pw).then(function (res) {
      return { ok: true, res: res, cred: cred };
    }, function (err) {
      return { ok: false, err: err };
    }).then(function (r) {
      if (!r.ok) {
        if (isRoomPassError(r.err)) { lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.'); return; }
        if (r.err && r.err.name !== 'ApiError') { // 네트워크 오류는 자동 로그인 정보를 지우지 않고 알림만
          toast(errMessage(r.err, '목록을 불러오지 못했어요. 새로고침을 눌러 보세요.'), 'error', 3800);
          return refreshRoom().catch(function () {});
        }
        // 저장된 개인 비번이 바뀌었거나 닉네임이 사라진 경우에만 조용히 로그인 창을 띄운다
        setMe(null);
        return refreshRoom().catch(function () {}).then(function () {
          if ($('app').hidden) return;
          openMeModal();
          setText('meError', '저장된 자동 로그인이 풀렸어요. 개인 비밀번호를 다시 확인해 주세요.');
        });
      }
      setMe({ id: r.res.id, nickname: r.res.nickname, pw: r.cred.pw });
      return refreshRoom().catch(function (err) {
        if (isRoomPassError(err)) { lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.'); return; }
        toast(errMessage(err, '목록을 불러오지 못했어요. 새로고침을 눌러 보세요.'), 'error', 3800);
      });
    });
  }

  function setMe(me) {
    state.me = me || null;
    try {
      if (me) {
        sessionStorage.setItem(KEYS.me, JSON.stringify(me));
        localStorage.setItem(KEYS.lastNick, me.nickname);
      } else {
        sessionStorage.removeItem(KEYS.me);
      }
    } catch (e) { /* ignore */ }
    writeAutoMe(me ? { nickname: me.nickname, pw: me.pw } : null);
  }

  /* ==========================================================================
     11. 모달
     ========================================================================== */
  var lastFocusEl = null;

  function openModal(id) {
    lastFocusEl = document.activeElement;
    $('modalBackdrop').hidden = false;
    ['sheetAdd', 'sheetMe', 'sheetViewer', 'sheetAdmin'].forEach(function (s) { $(s).hidden = (s !== id); });
    setTimeout(function () {
      var target = $(id).querySelector('input:not([type=hidden]), select, button.primary');
      try { if (target) target.focus(); } catch (e) { /* ignore */ }
    }, 40);
  }

  function closeModal() {
    if ($('modalBackdrop').hidden) return;
    $('modalBackdrop').hidden = true;
    ['sheetAdd', 'sheetMe', 'sheetViewer', 'sheetAdmin'].forEach(function (s) { $(s).hidden = true; });
    view.pid = null;
    view.lectureNo = null;
    view.shot = null;
    view.confirm = false;
    try { if (lastFocusEl && lastFocusEl.focus) lastFocusEl.focus(); } catch (e) { /* ignore */ }
  }

  function openAddModal() {
    $('addForm').reset();
    setText('addError', '');
    openModal('sheetAdd');
  }

  function openMeModal() {
    setText('meError', '');
    $('loginPw').value = '';
    var sel = $('loginNick');
    sel.textContent = '';
    var list = orderedParticipants().slice().sort(function (a, b) {
      var ta = parseTime(a.created_at) || 0, tb = parseTime(b.created_at) || 0;
      return ta - tb;
    });
    list.forEach(function (p) {
      var opt = document.createElement('option');
      opt.value = p.nickname;
      opt.textContent = p.nickname;
      sel.appendChild(opt);
    });
    var prefer = (state.me && state.me.nickname) || localStorage.getItem(KEYS.lastNick) || '';
    if (prefer && list.some(function (p) { return p.nickname === prefer; })) sel.value = prefer;

    var now = $('meNow');
    if (state.me) {
      now.hidden = false;
      now.textContent = '';
      now.appendChild(document.createTextNode('지금 '));
      now.appendChild(el('b', null, state.me.nickname));
      now.appendChild(document.createTextNode(' 님으로 로그인 중이에요. 내 칸이 맨 앞에 있고, 내 칸만 고칠 수 있어요.'));
    } else {
      now.hidden = true;
    }
    $('meLogout').hidden = !state.me;

    var hasList = list.length > 0;
    $('loginNick').disabled = !hasList;
    $('loginPw').disabled = !hasList;
    $('meSubmit').disabled = !hasList;
    if (!hasList) setText('meError', '아직 참여자가 없어요. 먼저 닉네임을 추가해 주세요.');
    openModal('sheetMe');
  }

  function onAddSubmit(e) {
    e.preventDefault();
    if (state.busy) return;
    var nick = normNick($('addNick').value);
    var pw = String($('addPw').value || '');
    var pw2 = String($('addPw2').value || '');
    setText('addError', '');
    if (!nick) { setText('addError', '닉네임을 입력해 주세요.'); $('addNick').focus(); return; }
    if (nick.length > 12) { setText('addError', '닉네임은 12자까지 쓸 수 있어요.'); $('addNick').focus(); return; }
    if (pw.length < 4) { setText('addError', '개인 비밀번호는 4자 이상으로 정해 주세요.'); $('addPw').focus(); return; }
    if (pw !== pw2) { setText('addError', '개인 비밀번호가 서로 달라요. 다시 확인해 주세요.'); $('addPw2').focus(); return; }

    setBusy(true, 'addSubmit', '만드는 중…');
    store().addParticipant(state.pass, nick, pw).then(function (res) {
      setMe({ id: res.id, nickname: res.nickname, pw: pw });
      $('addForm').reset();
      closeModal();
      toast(res.nickname + ' 님, 환영해요! 내 칸이 맨 앞으로 왔어요.', 'ok', 3200);
      return refreshRoom().catch(function (err) {
        toast(errMessage(err, '목록을 새로 불러오지 못했어요.'), 'error', 3600);
      });
    }).catch(function (err) {
      setText('addError', errMessage(err, '닉네임을 추가하지 못했어요. 잠시 뒤 다시 시도해 주세요.'));
    }).then(function () { setBusy(false, 'addSubmit'); });
  }

  function onMeSubmit(e) {
    e.preventDefault();
    if (state.busy) return;
    var nick = $('loginNick').value;
    var pw = String($('loginPw').value || '');
    setText('meError', '');
    if (!nick) { setText('meError', '닉네임을 골라 주세요.'); return; }
    if (!pw) { setText('meError', '개인 비밀번호를 입력해 주세요.'); $('loginPw').focus(); return; }
    setBusy(true, 'meSubmit', '확인 중…');
    store().login(state.pass, nick, pw).then(function (res) {
      setMe({ id: res.id, nickname: res.nickname, pw: pw });
      $('loginPw').value = '';
      closeModal();
      toast(res.nickname + ' 님으로 로그인했어요. 내 칸이 맨 앞으로 왔어요.', 'ok', 3200);
      return refreshRoom().catch(function (err) {
        toast(errMessage(err, '목록을 새로 불러오지 못했어요.'), 'error', 3600);
      });
    }).catch(function (err) {
      setText('meError', errMessage(err, '로그인하지 못했어요. 잠시 뒤 다시 시도해 주세요.'));
    }).then(function () { setBusy(false, 'meSubmit'); });
  }

  function logoutMe() {
    setMe(null);
    closeModal();
    renderAll();
    toast('로그아웃했어요. 이제 모두의 인증샷만 볼 수 있어요.');
  }

  /* ==========================================================================
     10-2. 인증샷 온디맨드 로딩 + 기기 캐시
          · 첫 화면(목록)에는 사진을 싣지 않고, 칸을 눌러 크게 볼 때 한 장만 불러온다.
          · 한 번 연 사진은 메모리(shotMem) → IndexedDB 에 저장해 다시 누르면 즉시 연다.
     ========================================================================== */
  var SHOT_DB = 'hc-shot-cache-v1';
  var SHOT_STORE = 'shots';
  var SHOT_CACHE_MAX = 60;
  var shotMem = Object.create(null);
  var shotDbPromise = null;

  function shotKey(pid, n) { return String(pid) + ':' + String(n); }

  function openShotDb() {
    if (!('indexedDB' in window) || !window.indexedDB) return Promise.resolve(null);
    if (shotDbPromise) return shotDbPromise;
    shotDbPromise = new Promise(function (resolve) {
      try {
        var req = window.indexedDB.open(SHOT_DB, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(SHOT_STORE)) db.createObjectStore(SHOT_STORE, { keyPath: 'key' });
        };
        req.onsuccess = function () {
          var db = req.result;
          try { db.onversionchange = function () { try { db.close(); } catch (e) { /* ignore */ } }; } catch (e) { /* ignore */ }
          resolve(db);
        };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) { resolve(null); }
    });
    return shotDbPromise;
  }

  function idbGetShot(key) {
    return openShotDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(SHOT_STORE, 'readonly');
          var req = tx.objectStore(SHOT_STORE).get(key);
          req.onsuccess = function () { resolve(req.result || null); };
          req.onerror = function () { resolve(null); };
        } catch (e) { resolve(null); }
      });
    }).catch(function () { return null; });
  }

  function idbPutShot(entry) {
    return openShotDb().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(SHOT_STORE, 'readwrite');
          var os = tx.objectStore(SHOT_STORE);
          os.put(entry);
          var all = os.getAll();
          all.onsuccess = function () {
            var list = all.result || [];
            if (list.length > SHOT_CACHE_MAX) {
              list.sort(function (a, b) { return (a.savedAt || 0) - (b.savedAt || 0); });
              for (var i = 0; i < list.length - SHOT_CACHE_MAX; i++) os.delete(list[i].key);
            }
          };
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
          tx.onabort = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    }).catch(function () {});
  }

  function idbDelShot(key) {
    return openShotDb().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(SHOT_STORE, 'readwrite');
          tx.objectStore(SHOT_STORE).delete(key);
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
          tx.onabort = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    }).catch(function () {});
  }

  function idbDelShotsOf(pid) {
    var head = String(pid) + ':';
    return openShotDb().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(SHOT_STORE, 'readwrite');
          var os = tx.objectStore(SHOT_STORE);
          var keysReq = os.getAllKeys();
          keysReq.onsuccess = function () {
            (keysReq.result || []).forEach(function (k) {
              if (String(k).indexOf(head) === 0) os.delete(k);
            });
          };
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
          tx.onabort = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    }).catch(function () {});
  }

  function idbClearShots() {
    return openShotDb().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(SHOT_STORE, 'readwrite');
          tx.objectStore(SHOT_STORE).clear();
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
          tx.onabort = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    }).catch(function () {});
  }

  function shotCacheDrop(pid, n) {
    var key = shotKey(pid, n);
    delete shotMem[key];
    idbDelShot(key);
  }

  function shotCacheDropPid(pid) {
    var head = String(pid) + ':';
    Object.keys(shotMem).forEach(function (k) { if (k.indexOf(head) === 0) delete shotMem[k]; });
    idbDelShotsOf(pid);
  }

  function shotCacheClear() {
    Object.keys(shotMem).forEach(function (k) { delete shotMem[k]; });
    return idbClearShots();
  }

  /* 목록 메타에 updated_at 이 있으면(최적화 SQL 적용 후) 캐시가 오래됐을 때만 다시 불러온다 */
  function shotIsFresh(shot, metaUpdatedAt) {
    if (!shot || !shot.image_data) return false;
    if (!metaUpdatedAt || !shot.updated_at) return true;
    return String(shot.updated_at) === String(metaUpdatedAt);
  }

  function normalizeShot(shot) {
    // 화면에 필요한 필드만 보관 (예전 서버 응답에 thumb_data 가 섞여 와도 캐시엔 남기지 않는다)
    return {
      lecture_no: shot.lecture_no,
      nickname: shot.nickname,
      certified_at: shot.certified_at,
      date_kst: shot.date_kst,
      updated_at: shot.updated_at || null,
      image_data: shot.image_data
    };
  }

  /* 크게 보기 */
  function openViewer(pid, lectureNo) {
    var p = findParticipant(pid);
    var info = LECTURE_INFO[lectureNo - 1];
    if (!p || !info) return;
    view.pid = pid;
    view.lectureNo = lectureNo;
    view.shot = null;
    view.confirm = false;

    $('viewerSub').textContent = p.nickname + (state.me && state.me.id === pid ? ' (나)' : '') + ' · ' + lectureNo + '강 · ' + shortYmd(info.ymd) + '(' + DOW[info.dow] + ')';
    $('viewerTitle').textContent = info.titleWithTime;
    $('viewerMeta').textContent = '';
    var img = $('viewerImg');
    img.hidden = true;
    img.removeAttribute('src');
    $('viewerSpin').hidden = false;
    $('viewerReplace').hidden = true;
    $('viewerDelete').hidden = true;
    $('viewerConfirm').hidden = true;
    openModal('sheetViewer');
    loadViewerShot();
  }

  function showViewerShot(pid, lectureNo, shot) {
    view.shot = shot;
    var img = $('viewerImg');
    img.src = shot.image_data;
    img.hidden = false;
    $('viewerSpin').hidden = true;
    var ms = parseTime(shot.certified_at);
    var ymd = kstYmd(ms);
    var kb = Math.max(1, Math.round(shot.image_data.length * 0.75 / 1024));
    var parts = ['인증일 ' + shortYmd(ymd) + '(' + DOW[ymdDow(ymd)] + ') ' + kstClock(ms), '원본 ' + kb + 'KB로 자동 압축됨'];
    var isMine = state.me && state.me.id === pid;
    var locked = false;
    if (isMine) {
      var me = myParticipant();
      locked = isParticipantLocked(me);
      if (locked) parts.push('완강 실패로 잠긴 계정이라 수정할 수 없어요');
    }
    $('viewerMeta').textContent = parts.join(' · ');
    $('viewerReplace').hidden = !(isMine && !locked);
    $('viewerDelete').hidden = !(isMine && !locked);
    $('viewerConfirm').hidden = true;
  }

  function viewerCheckMeta(pid, n) {
    var p = findParticipant(pid);
    if (!p || !p.checks) return null;
    for (var i = 0; i < p.checks.length; i++) if (p.checks[i].lecture_no === n) return p.checks[i];
    return null;
  }

  function loadViewerShot(force) {
    var pid = view.pid;
    var n = view.lectureNo;
    if (pid == null || n == null) return;
    var token = (view.loadToken = (view.loadToken || 0) + 1);
    var key = shotKey(pid, n);
    var meta = viewerCheckMeta(pid, n);
    var metaUpdated = meta ? meta.updated_at : null;

    function current() { return view.pid === pid && view.lectureNo === n && view.loadToken === token; }
    function use(shot) { if (current()) showViewerShot(pid, n, shot); }

    if (force) shotCacheDrop(pid, n);

    var mem = shotMem[key];
    if (!force && shotIsFresh(mem, metaUpdated)) { use(mem); return; }

    $('viewerSpin').hidden = false;
    idbGetShot(key).then(function (rec) {
      if (!current()) return;
      var cached = rec && rec.shot ? normalizeShot(rec.shot) : null;
      if (!force && shotIsFresh(cached, metaUpdated)) {
        shotMem[key] = cached;
        use(cached);
        return;
      }
      return store().getShot(state.pass, pid, n).then(function (shot) {
        if (!current() || !shot) return;
        var clean = normalizeShot(shot);
        shotMem[key] = clean;
        idbPutShot({ key: key, pid: pid, lectureNo: n, savedAt: Date.now(), shot: clean });
        use(clean);
      }).catch(function (err) {
        if (!current()) return;
        $('viewerSpin').hidden = true;
        $('viewerMeta').textContent = errMessage(err, '인증샷을 불러오지 못했어요.');
      });
    });
  }

  function askDeleteShot() {
    if (!view.shot || !state.me) return;
    // 이전 삭제 시도에서 버튼이 '지우는 중…' 상태로 남아 있지 않도록 매번 초기화
    setBusy(false, 'viewerDeleteYes');
    $('viewerDelete').hidden = true;
    $('viewerReplace').hidden = true;
    $('viewerConfirm').hidden = false;
  }

  function cancelDeleteShot() {
    $('viewerConfirm').hidden = true;
    var isMine = !!(state.me && state.me.id === view.pid);
    $('viewerDelete').hidden = !isMine;
    $('viewerReplace').hidden = !isMine;
  }

  function confirmDeleteShot() {
    if (state.busy) return;
    if (view.pid == null || view.lectureNo == null || !state.me) return;
    var n = view.lectureNo;
    setBusy(true, 'viewerDeleteYes', '지우는 중…');
    store().deleteShot(state.pass, state.me.nickname, state.me.pw, n).then(function () {
      setBusy(false, 'viewerDeleteYes');
      shotCacheDrop(state.me.id, n);
      closeModal();
      toast(n + '강 인증샷을 지웠어요.', 'ok');
      return refreshRoom().catch(function (err) { toast(errMessage(err, '목록을 새로 불러오지 못했어요.'), 'error', 3600); });
    }).catch(function (err) {
      setBusy(false, 'viewerDeleteYes');
      toast(errMessage(err, '삭제하지 못했어요. 잠시 뒤 다시 시도해 주세요.'), 'error', 3600);
      if (err && err.name === 'ApiError') { cancelDeleteShot(); }
    });
  }

  /* ==========================================================================
     11-2. 관리자 (supabase-admin.sql RPC)
          · 관리자 비번을 서버(hc_admin_login)로 확인하고, 통과하면 이 브라우저(localStorage)에 기억
          · 참여자: 잠금 예외 해제/복원 · 개인 비번 재설정 · 닉네임(인증샷·메세지 포함) 삭제
          · 메세지: 삭제
     ========================================================================== */
  var adminState = { pendingDeletePerson: null, pendingDeleteNote: null, pwFor: null };

  function readAdminCred() {
    try {
      var a = JSON.parse(localStorage.getItem(KEYS.admin) || 'null');
      if (a && typeof a.pw === 'string' && a.pw) return a.pw;
    } catch (e) { /* ignore */ }
    return null;
  }
  function writeAdminCred(pw) {
    try {
      if (pw) localStorage.setItem(KEYS.admin, JSON.stringify({ pw: pw }));
      else localStorage.removeItem(KEYS.admin);
    } catch (e) { /* ignore */ }
  }
  function adminErrMsg(err, fallback) {
    if (err && err.code === 'PGRST202') return '관리자 기능이 서버에 아직 설치되지 않았어요. supabase-admin.sql을 SQL Editor에서 실행해 주세요.';
    return errMessage(err, fallback);
  }
  function adminFail(err, fallback) {
    var msg = adminErrMsg(err, fallback);
    if (err && err.code === 'PGRST202') toast(msg, 'error', 5200);
    else toast(msg, 'error', 3600);
  }

  function adminShowLogin(msg) {
    $('adminLoginForm').hidden = false;
    $('adminPanel').hidden = true;
    $('adminLogout').hidden = true;
    setText('adminError', msg || '');
  }

  function adminShowPanel() {
    $('adminLoginForm').hidden = true;
    $('adminPanel').hidden = false;
    $('adminLogout').hidden = false;
    setText('adminError', '');
    renderAdmin();
  }

  function openAdminModal() {
    adminState.pendingDeletePerson = null;
    adminState.pendingDeleteNote = null;
    adminState.pwFor = null;
    $('adminPw').value = '';
    adminShowLogin('');
    openModal('sheetAdmin');
    var saved = readAdminCred();
    if (!saved) return;
    // 저장해 둔 관리자 비번을 서버로 조용히 다시 확인한다
    setText('adminError', '관리자 확인 중…');
    store().adminLogin(state.pass, saved).then(function (ok) {
      if (ok) { state.adminPw = saved; adminShowPanel(); }
      else { writeAdminCred(null); state.adminPw = null; adminShowLogin(''); }
    }).catch(function (err) {
      writeAdminCred(null);
      state.adminPw = null;
      adminShowLogin(adminErrMsg(err, '관리자 확인 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.'));
    });
  }

  function onAdminSubmit(e) {
    e.preventDefault();
    if (state.busy) return;
    var pw = String($('adminPw').value || '');
    setText('adminError', '');
    if (!pw) { setText('adminError', '관리자 비밀번호를 입력해 주세요.'); $('adminPw').focus(); return; }
    setBusy(true, 'adminSubmit', '확인 중…');
    store().adminLogin(state.pass, pw).then(function (ok) {
      if (!ok) {
        setText('adminError', '관리자 비밀번호가 맞지 않아요.');
        try { $('adminPw').select(); } catch (e2) { /* ignore */ }
        return;
      }
      state.adminPw = pw;
      writeAdminCred(pw);
      $('adminPw').value = '';
      adminShowPanel();
      toast('관리자로 열었어요.', 'ok');
    }).catch(function (err) {
      setText('adminError', adminErrMsg(err, '관리자 확인 중 문제가 생겼어요. 잠시 뒤 다시 시도해 주세요.'));
    }).then(function () { setBusy(false, 'adminSubmit'); });
  }

  function adminLogout() {
    writeAdminCred(null);
    state.adminPw = null;
    $('adminPw').value = '';
    adminState.pendingDeletePerson = null;
    adminState.pendingDeleteNote = null;
    adminState.pwFor = null;
    adminShowLogin('');
    toast('관리자 로그아웃했어요. 이 브라우저에 더 이상 기억하지 않아요.');
  }

  function renderAdmin() {
    var people = $('adminPeople');
    var notesBox = $('adminNotes');
    if (!people || !notesBox) return;
    people.textContent = '';
    notesBox.textContent = '';
    var list = orderedParticipants();
    var notes = state.notes || [];
    $('adminPeopleCount').textContent = String(list.length);
    $('adminNotesCount').textContent = String(notes.length);

    if (!list.length) people.appendChild(el('p', 'admin-empty', '아직 참여자가 없어요.'));
    list.forEach(function (p) {
      var ev = evalOfParticipant(p);
      var cnt = (p.checks || []).length;
      var row = el('div', 'admin-row');
      row.dataset.pid = p.id;
      var main = el('div', 'admin-row-main');
      main.appendChild(el('b', 'admin-name', p.nickname));
      main.appendChild(el('span', 'admin-meta', cnt + '/49강'));
      if (ev.bypassed) main.appendChild(el('span', 'admin-badge ok', '잠금 해제(예외 통과)'));
      else if (ev.locked) main.appendChild(el('span', 'admin-badge fail', '완강 실패 · ' + ev.failedWeek + '주차'));
      if (p.bypass && !ev.bypassed) main.appendChild(el('span', 'admin-badge ok', '잠금 예외 중'));
      if (!ev.locked && !p.bypass) main.appendChild(el('span', 'admin-badge', '정상'));
      row.appendChild(main);

      var acts = el('div', 'admin-row-acts');
      var ub = el('button', 'btn admin-btn' + (p.bypass ? '' : (ev.locked ? ' primary' : '')), p.bypass ? '잠금 복원' : '잠금 해제');
      ub.type = 'button'; ub.dataset.act = 'unlock'; ub.dataset.pid = p.id;
      acts.appendChild(ub);
      var pb = el('button', 'btn admin-btn', '비번 재설정');
      pb.type = 'button'; pb.dataset.act = 'pw'; pb.dataset.pid = p.id;
      acts.appendChild(pb);
      if (adminState.pendingDeletePerson === p.id) {
        acts.appendChild(el('span', 'admin-warn', '정말 삭제? 인증샷·메세지도 함께 지워져요'));
        var yes = el('button', 'btn admin-btn danger', '삭제');
        yes.type = 'button'; yes.dataset.act = 'del-yes'; yes.dataset.pid = p.id;
        var no = el('button', 'btn admin-btn', '취소');
        no.type = 'button'; no.dataset.act = 'del-cancel';
        acts.appendChild(yes); acts.appendChild(no);
      } else {
        var db = el('button', 'btn admin-btn danger-text', '삭제');
        db.type = 'button'; db.dataset.act = 'del'; db.dataset.pid = p.id;
        acts.appendChild(db);
      }
      row.appendChild(acts);

      if (adminState.pwFor === p.id) {
        var f = el('form', 'admin-pw-form');
        f.dataset.pid = p.id;
        f.noValidate = true;
        var inp = document.createElement('input');
        inp.type = 'password'; inp.className = 'admin-pw-input'; inp.maxLength = 40;
        inp.placeholder = '새 개인 비밀번호 (4자 이상)'; inp.autocomplete = 'new-password';
        inp.setAttribute('aria-label', p.nickname + ' 새 개인 비밀번호');
        var ok = el('button', 'btn primary admin-btn', '적용'); ok.type = 'submit';
        var cc = el('button', 'btn admin-btn', '취소'); cc.type = 'button'; cc.dataset.act = 'pw-cancel';
        f.appendChild(inp); f.appendChild(ok); f.appendChild(cc);
        row.appendChild(f);
      }
      people.appendChild(row);
    });

    if (!notes.length) notesBox.appendChild(el('p', 'admin-empty', '메세지가 없어요.'));
    notes.forEach(function (n) {
      var row = el('div', 'admin-row admin-note-row');
      var main = el('div', 'admin-row-main');
      main.appendChild(el('span', 'admin-note-body', n.body));
      var ms = parseTime(n.created_at);
      main.appendChild(el('span', 'admin-meta', (n.nickname || '') + ' · ' + (isFinite(ms) ? kstDateTime(ms) : '')));
      row.appendChild(main);
      var acts = el('div', 'admin-row-acts');
      if (adminState.pendingDeleteNote === n.id) {
        acts.appendChild(el('span', 'admin-warn', '지울까요?'));
        var yn = el('button', 'btn admin-btn danger', '지우기');
        yn.type = 'button'; yn.dataset.act = 'delnote-yes'; yn.dataset.nid = n.id;
        var nn = el('button', 'btn admin-btn', '취소');
        nn.type = 'button'; nn.dataset.act = 'delnote-no';
        acts.appendChild(yn); acts.appendChild(nn);
      } else {
        var dn = el('button', 'btn admin-btn danger-text', '삭제');
        dn.type = 'button'; dn.dataset.act = 'delnote'; dn.dataset.nid = n.id;
        acts.appendChild(dn);
      }
      row.appendChild(acts);
      notesBox.appendChild(row);
    });
  }

  function onAdminPeopleClick(e) {
    var btn = e.target && e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    var act = btn.dataset.act;
    var pid = btn.dataset.pid;
    var p = pid ? findParticipant(pid) : null;
    if (act === 'unlock') {
      if (!p || !state.adminPw) return;
      var target = !p.bypass;
      btn.disabled = true;
      store().adminToggleUnlock(state.pass, state.adminPw, pid, target).then(function () {
        toast(target ? p.nickname + ' 님의 잠금을 예외로 풀어 주었어요.' : p.nickname + ' 님에게 다시 규칙을 적용했어요.', 'ok', 3200);
        return refreshRoom();
      }).then(function () { renderAdmin(); }).catch(function (err) {
        btn.disabled = false;
        adminFail(err, '잠금 설정을 바꾸지 못했어요.');
      });
      return;
    }
    if (act === 'pw') {
      adminState.pwFor = (adminState.pwFor === pid ? null : pid);
      adminState.pendingDeletePerson = null;
      renderAdmin();
      if (adminState.pwFor) {
        var inp = $('adminPeople').querySelector('form.admin-pw-form input');
        try { if (inp) inp.focus(); } catch (e2) { /* ignore */ }
      }
      return;
    }
    if (act === 'pw-cancel') { adminState.pwFor = null; renderAdmin(); return; }
    if (act === 'del') { adminState.pendingDeletePerson = pid; adminState.pwFor = null; renderAdmin(); return; }
    if (act === 'del-cancel') { adminState.pendingDeletePerson = null; renderAdmin(); return; }
    if (act === 'del-yes') {
      if (!p || !state.adminPw) return;
      btn.disabled = true;
      store().adminDeleteParticipant(state.pass, state.adminPw, pid).then(function () {
        adminState.pendingDeletePerson = null;
        shotCacheDropPid(pid);
        toast(p.nickname + ' 님과 인증샷·메세지를 지웠어요.', 'ok', 3200);
        if (state.me && state.me.id === pid) setMe(null);
        return refreshRoom();
      }).then(function () { renderAdmin(); }).catch(function (err) {
        btn.disabled = false;
        adminFail(err, '참여자를 지우지 못했어요.');
      });
    }
  }

  function onAdminPeopleSubmit(e) {
    var f = e.target && e.target.closest ? e.target.closest('form.admin-pw-form') : null;
    if (!f) return;
    e.preventDefault();
    var pid = f.dataset.pid;
    var inp = f.querySelector('input');
    var pw = String(inp && inp.value || '');
    if (pw.length < 4 || pw.length > 40) {
      toast('새 개인 비밀번호는 4자 이상 40자 이하로 정해 주세요.', 'error', 3200);
      try { if (inp) inp.focus(); } catch (e2) { /* ignore */ }
      return;
    }
    if (!state.adminPw) return;
    var p = findParticipant(pid);
    var submit = f.querySelector('button[type=submit]');
    if (submit) submit.disabled = true;
    store().adminResetPw(state.pass, state.adminPw, pid, pw).then(function () {
      adminState.pwFor = null;
      toast((p ? p.nickname : '') + ' 님의 개인 비밀번호를 새로 바꿨어요. 새 비번을 알려 주세요.', 'ok', 3600);
      renderAdmin();
    }).catch(function (err) {
      if (submit) submit.disabled = false;
      adminFail(err, '비밀번호를 바꾸지 못했어요.');
    });
  }

  function onAdminNotesClick(e) {
    var btn = e.target && e.target.closest ? e.target.closest('button[data-act]') : null;
    if (!btn) return;
    var act = btn.dataset.act;
    var nid = btn.dataset.nid;
    if (act === 'delnote') { adminState.pendingDeleteNote = nid; renderAdmin(); return; }
    if (act === 'delnote-no') { adminState.pendingDeleteNote = null; renderAdmin(); return; }
    if (act === 'delnote-yes') {
      if (!state.adminPw) return;
      btn.disabled = true;
      store().adminDeleteNote(state.pass, state.adminPw, nid).then(function () {
        adminState.pendingDeleteNote = null;
        toast('메세지를 지웠어요.', 'ok');
        return refreshRoom();
      }).then(function () { renderAdmin(); }).catch(function (err) {
        btn.disabled = false;
        adminFail(err, '메세지를 지우지 못했어요.');
      });
    }
  }

  /* ==========================================================================
     12. 이미지 선택 · Canvas 자동 압축 · 업로드
     ========================================================================== */
  function startPick(lectureNo) {
    if (!state.me) {
      toast('먼저 내 닉네임으로 로그인해 주세요.', 'error', 3200);
      return;
    }
    var mp = myParticipant();
    if (isParticipantLocked(mp)) {
      toast('완강 실패로 잠긴 계정이라 더는 인증할 수 없어요.', 'error', 3400);
      return;
    }
    state.pendingLecture = lectureNo;
    var fi = $('fileInput');
    fi.value = '';
    fi.click();
  }

  function srcSize(bmp) {
    if (bmp.naturalWidth != null) return { w: bmp.naturalWidth, h: bmp.naturalHeight };
    return { w: bmp.width, h: bmp.height };
  }

  function loadViaImg(file) {
    return new Promise(function (resolve, reject) {
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        resolve(img);
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error('이 사진은 열 수 없어요. JPG·PNG 같은 다른 사진으로 시도해 주세요.'));
      };
      img.src = url;
    });
  }

  function loadBitmap(file) {
    if (window.createImageBitmap) {
      var p = null;
      try { p = createImageBitmap(file, { imageOrientation: 'from-image' }); }
      catch (e) { p = null; }
      if (p && p.then) {
        return p.then(function (bmp) {
          if (!srcSize(bmp).w) throw new Error('empty');
          return bmp;
        }).catch(function () { return loadViaImg(file); });
      }
    }
    return loadViaImg(file);
  }

  function drawScaled(bmp, w, h) {
    var c = document.createElement('canvas');
    c.width = w; c.height = h;
    var g = c.getContext('2d');
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.drawImage(bmp, 0, 0, w, h);
    return c;
  }

  /* 최대 변 1200px · WebP(미지원 브라우저는 JPEG) · 용량 맞출 때까지 품질/크기 단계적 축소 */
  function compressImage(file) {
    return loadBitmap(file).then(function (bmp) {
      var s = srcSize(bmp);
      if (!s.w || !s.h) throw new Error('이 사진은 열 수 없어요. 다른 사진으로 시도해 주세요.');
      var scale = Math.min(1, 1200 / Math.max(s.w, s.h));
      var w0 = Math.max(1, Math.round(s.w * scale));
      var h0 = Math.max(1, Math.round(s.h * scale));
      var tries = [
        [w0, h0, 0.72], [w0, h0, 0.58], [w0, h0, 0.46],
        [Math.max(1, Math.round(w0 * 0.8)), Math.max(1, Math.round(h0 * 0.8)), 0.5],
        [Math.max(1, Math.round(w0 * 0.65)), Math.max(1, Math.round(h0 * 0.65)), 0.45],
        [Math.max(1, Math.round(w0 * 0.5)), Math.max(1, Math.round(h0 * 0.5)), 0.45]
      ];
      var best = null;
      for (var i = 0; i < tries.length; i++) {
        var c = drawScaled(bmp, tries[i][0], tries[i][1]);
        var url = encodeCanvas(c, tries[i][2]);
        best = { url: url, w: tries[i][0], h: tries[i][1] };
        if (url.length <= LIMITS.clientImageChars) break;
      }
      if (!best || best.url.length > LIMITS.imageChars) {
        throw new Error('사진 용량을 줄이지 못했어요. 조금 작은 사진으로 시도해 주세요.');
      }

      var ts = Math.min(1, 220 / Math.max(best.w, best.h));
      var tw = Math.max(1, Math.round(best.w * ts));
      var th = Math.max(1, Math.round(best.h * ts));
      var tc = drawScaled(bmp, tw, th);
      var thumb = encodeCanvas(tc, 0.62);
      if (thumb.length > LIMITS.clientThumbChars) {
        var tc2 = drawScaled(bmp, Math.max(1, Math.round(tw * 0.72)), Math.max(1, Math.round(th * 0.72)));
        thumb = encodeCanvas(tc2, 0.5);
      }
      if (thumb.length > LIMITS.thumbChars) throw new Error('썸네일을 만들지 못했어요. 다른 사진으로 시도해 주세요.');

      if (typeof bmp.close === 'function') { try { bmp.close(); } catch (e) { /* ignore */ } }
      return { full: best.url, thumb: thumb, width: best.w, height: best.h, original: { w: s.w, h: s.h } };
    });
  }

  function handlePickedFile(file) {
    var n = state.pendingLecture;
    state.pendingLecture = null;
    if (!file || n == null) return;
    if (!state.me) { toast('먼저 내 닉네임으로 로그인해 주세요.', 'error', 3200); return; }
    var mp = myParticipant();
    if (isParticipantLocked(mp)) {
      toast('완강 실패로 잠긴 계정이라 더는 인증할 수 없어요.', 'error', 3400);
      return;
    }
    if (file.size > 40 * 1024 * 1024) {
      toast('40MB 이하의 사진을 골라 주세요.', 'error', 3200);
      return;
    }
    toast(n + '강 사진을 줄여서 올리는 중…', 'info', 0);
    compressImage(file).then(function (out) {
      return store().uploadShot(state.pass, state.me.nickname, state.me.pw, n, out.full, out.thumb);
    }).then(function (res) {
      var lbl = shortYmd(res.date_kst || kstYmd(parseTime(res.certified_at)));
      shotCacheDrop(state.me.id, n); // 바뀐 사진은 캐시를 비우고 새로 받는다
      toast(n + '강 인증 완료 · ' + lbl + ' 인증', 'ok', 3000);
      return refreshRoom().then(function () {
        if (!$('modalBackdrop').hidden && !$('sheetViewer').hidden && view.lectureNo === n) loadViewerShot(true);
      }).catch(function (err) {
        toast(errMessage(err, '목록을 새로 불러오지 못했어요.'), 'error', 3600);
      });
    }).catch(function (err) {
      console.warn(err);
      if (isRoomPassError(err)) { lockOut('공용 비밀번호가 바뀌었거나 잠금이 풀렸어요. 다시 입력해 주세요.'); return; }
      toast(errMessage(err, '업로드하지 못했어요. 잠시 뒤 다시 시도해 주세요.'), 'error', 3800);
    });
  }

  /* ==========================================================================
     13. 이벤트 연결 · 부팅
     ========================================================================== */
  function bindEvents() {
    $('lockForm').addEventListener('submit', onLockSubmit);

    $('btnMe').addEventListener('click', openMeModal);
    $('btnAdd').addEventListener('click', openAddModal);
    $('btnRefresh').addEventListener('click', function () {
      if (!state.pass) return;
      var b = $('btnRefresh');
      b.disabled = true;
      refreshRoom().then(function () { toast('새로고침했어요.'); })
        .catch(function (err) { toast(errMessage(err, '새로고침하지 못했어요.'), 'error', 3600); })
        .then(function () { b.disabled = false; });
    });
    $('btnLock').addEventListener('click', function () { lockOut(''); });

    $('grid').addEventListener('click', function (e) {
      // 데모 초기화(코너의 링크) — 표를 다시 그릴 때마다 새로 만들어지므로 여기서 위임 처리한다
      if (e.target && e.target.closest && e.target.closest('#demoReset')) {
        try { localStorage.removeItem(KEYS.demoRoom); } catch (e2) { /* ignore */ }
        shotCacheClear();
        setMe(null);
        refreshRoom().then(function () { toast('데모 데이터를 처음 상태로 되돌렸어요.'); })
          .catch(function (err) { toast(errMessage(err, '초기화하지 못했어요.'), 'error'); });
        return;
      }
      var btn = e.target && e.target.closest ? e.target.closest('.shot') : null;
      if (!btn) return;
      var pid = btn.dataset.pid;
      var n = parseInt(btn.dataset.lecture, 10);
      if (btn.dataset.kind === 'add') startPick(n);
      else if (btn.dataset.kind === 'view') openViewer(pid, n);
    });

    $('modalBackdrop').addEventListener('click', function (e) {
      if (e.target === $('modalBackdrop')) closeModal();
    });
    Array.prototype.forEach.call(document.querySelectorAll('[data-close]'), function (b) {
      b.addEventListener('click', closeModal);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !$('modalBackdrop').hidden) closeModal();
    });

    $('addForm').addEventListener('submit', onAddSubmit);
    $('meForm').addEventListener('submit', onMeSubmit);
    $('meLogout').addEventListener('click', logoutMe);
    $('meGoAdd').addEventListener('click', function () { setText('meError', ''); openAddModal(); });

    $('btnAdmin').addEventListener('click', openAdminModal);
    $('adminLoginForm').addEventListener('submit', onAdminSubmit);
    $('adminLogout').addEventListener('click', adminLogout);
    $('adminPeople').addEventListener('click', onAdminPeopleClick);
    $('adminPeople').addEventListener('submit', onAdminPeopleSubmit);
    $('adminNotes').addEventListener('click', onAdminNotesClick);

    $('notesToggle').addEventListener('click', function () {
      state.notesOpen = !state.notesOpen;
      state.pendingNoteDelete = null;
      try { localStorage.setItem(KEYS.notesOpen, state.notesOpen ? '1' : '0'); } catch (e) { /* ignore */ }
      renderNotes();
    });

    $('viewerReplace').addEventListener('click', function () {
      if (view.lectureNo != null) startPick(view.lectureNo);
    });
    $('viewerDelete').addEventListener('click', askDeleteShot);
    $('viewerDeleteCancel').addEventListener('click', cancelDeleteShot);
    $('viewerDeleteYes').addEventListener('click', confirmDeleteShot);

    $('fileInput').addEventListener('change', function () {
      var f = $('fileInput').files && $('fileInput').files[0];
      handlePickedFile(f || null);
    });
  }

  function boot() {
    bindEvents();
    if (!isRemote()) $('demoRibbon').hidden = false;

    try {
      var savedMe = JSON.parse(sessionStorage.getItem(KEYS.me) || 'null');
      if (savedMe && savedMe.id && savedMe.nickname && typeof savedMe.pw === 'string') state.me = savedMe;
    } catch (e) { /* ignore */ }

    var unlocked = false;
    var savedPass = '';
    try {
      unlocked = localStorage.getItem(KEYS.unlocked) === '1';
      savedPass = localStorage.getItem(KEYS.pass) || '';
      state.notesOpen = localStorage.getItem(KEYS.notesOpen) === '1';
    } catch (e) { /* ignore */ }

    if (unlocked && savedPass) {
      state.pass = savedPass;
      store().verifyPasscode(savedPass).then(function (ok) {
        if (ok) return enterApp();
        showLock('다시 공용 비밀번호를 입력해 주세요.');
      }).catch(function (err) {
        showLock(errMessage(err, '연결이 원활하지 않아요. 잠시 뒤 다시 시도해 주세요.'));
      });
    } else {
      showLock('');
    }
    window.__hcReady = true;
  }

  /* ==========================================================================
     14. 테스트 · 디버그용 공개 (window.HC)
     ========================================================================== */
  window.HC = {
    mode: isRemote() ? 'remote' : 'demo',
    LECTURES: LECTURES,
    LECTURE_MINUTES: LECTURE_MINUTES,
    LECTURE_INFO: LECTURE_INFO,
    WEEKS: WEEKS,
    DOW: DOW,
    LIMITS: LIMITS,
    evaluateParticipant: evaluateParticipant,
    weekRangeLabel: weekRangeLabel,
    weekDeadlineLabel: weekDeadlineLabel,
    weekRuleText: weekRuleText,
    weekPassed: weekPassed,
    SKIP_YMD: SKIP_YMD,
    shortYmd: shortYmd,
    kstYmd: kstYmd,
    kstClock: kstClock,
    ymdDow: ymdDow,
    sha256Hex: sha256Hex,
    noteColor: noteColor,
    botNotice: botNotice,
    renderNotes: renderNotes,
    openAdminModal: openAdminModal,
    renderAdmin: renderAdmin,
    adminState: adminState,
    readAutoMe: readAutoMe,
    compressImage: compressImage,
    demoShotImage: demoShotImage,
    store: store,
    state: state,
    view: view,
    refreshRoom: refreshRoom,
    renderAll: renderAll,
    shotCache: { mem: shotMem, key: shotKey, drop: shotCacheDrop, dropPid: shotCacheDropPid, clear: shotCacheClear },
    resetDemo: function () { try { localStorage.removeItem(KEYS.demoRoom); } catch (e) { /* ignore */ } shotCacheClear(); },
    KEYS: KEYS
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
