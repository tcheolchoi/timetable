// 설명용 예시 학교 (18학급, 수석 1명과 전담 4명). operator.html의 '예시 자료로 개설'이 씁니다. 실제 이름은 없습니다.
const iso = d => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const day = (s, n) => { const [a, b, c] = s.split("-").map(Number); return iso(new Date(a, b - 1, c + n)); };
const ev = (id, name, date, p1, p2, grades = [], to = "", type = "event") => ({ id, type, name, date, to, p1, p2, grades });
const hol = (date, name, to) => ev("h" + date, name, date, 1, 6, [], to, "holiday");
const TERM = [["2027-03-02", "2027-07-16"], ["2027-08-23", "2027-12-31"]];
const EVENTS = [
  hol("2027-03-01", "삼일절"), hol("2027-05-03", "노동절 대체공휴일"), hol("2027-05-04", "학교장 재량휴업일"), hol("2027-05-05", "어린이날"), hol("2027-05-13", "부처님오신날"),
  hol("2027-07-19", "제헌절 대체공휴일"), hol("2027-08-16", "광복절 대체공휴일"), hol("2027-09-14", "추석 연휴", "2027-09-16"), hol("2027-10-04", "개천절 대체공휴일"),
  hol("2027-10-11", "한글날 대체공휴일"), hol("2027-12-27", "성탄절 대체공휴일"),
  ev("e1", "개학식", "2027-03-02", 1, 2), ev("e2", "현장체험학습", "2027-04-23", 1, 6, [3, 4]), ev("e3", "운동회", "2027-05-07", 1, 6), ev("e7", "수련회", "2027-06-09", 1, 6, [5, 6], "2027-06-11"),
  ev("e4", "방학식", "2027-07-16", 3, 4), ev("e5", "2학기 개학식", "2027-08-23", 1, 2), ev("e8", "학예회", "2027-11-05", 1, 4), ev("e6", "종업식", "2027-12-31", 3, 4)];
const blocked = (d, p, g) => EVENTS.some(e => d >= e.date && d <= (e.to || e.date) && p >= e.p1 && p <= e.p2 && (!e.grades.length || e.grades.includes(g)));
// 한 학기에서 그 요일의 날짜들
const dates = (n, w) => { const r = []; for (let d = TERM[n][0]; d <= TERM[n][1]; d = day(d, 1)) if (new Date(d + "T12:00").getDay() == w + 1) r.push(d); return r; };
const cls = gs => gs.flatMap(g => [1, 2, 3].map(i => g + "-" + i));
const blank = (name, q, grades, mode) => ({ subjects: [{ id: "s1", name, q1: q, q2: q, grades, ex: [] }], mode, open: {}, items: {}, memos: {}, extra: {}, ov: {}, own: [], done: {}, show: {}, off: {}, ob: {} });

export function sample() {
  const T = { t1: blank("안전", 17, [1, 2], "grade"), t2: blank("영어", 51, [5, 6], "self"), t3: blank("체육", 51, [3, 4], "self"), t4: blank("과학", 51, [3, 4], "self"), t5: blank("과학", 51, [5, 6], "self") }, base = {};
  // 전담 4명: 월~목 1~4교시와 금 1~2교시에 여섯 반을 차례로, 주 18시간
  for (const [t, gs, shift] of [["t2", [5, 6], 0], ["t5", [5, 6], 2], ["t3", [3, 4], 1], ["t4", [3, 4], 3]]) {
    const cs = cls(gs), used = {};
    for (let i = 0; i < 18; i++) base[`${t}|${i >> 2}|${i % 4 + 1}`] = { c: cs[(i + shift) % 6], s: "s1" };
    for (const n of [0, 1]) {
      const all = Object.keys(base).filter(k => k.startsWith(t + "|")).flatMap(k => { const [, w, p] = k.split("|"); return dates(n, +w).map(d => [d + "|" + p, base[k].c]); }).sort();
      for (const [k, c] of all) {
        if (blocked(k.slice(0, 10), +k.slice(-1), +c[0])) continue;
        // 총 시수를 채운 뒤의 칸은 비워 둡니다.
        if ((used[n + c] ??= 0) < 51) { used[n + c]++; T[t].items[k] = { b: 1, c, k: "class", s: "s1" }; } else T[t].off[k] = c;
      }
    }
  }
  // 수석: 학년에 칸을 지정합니다. 1학년은 1학기를 다 넣고 확정, 2학년은 넣는 중, 2학기는 비어 있음
  const a = T.t1;
  for (const [g, slots] of [[1, [[1, 2], [2, 2], [3, 2]]], [2, [[1, 3], [2, 3], [3, 3]]]]) for (const n of [0, 1]) slots.forEach(([w, p], i) => {
    dates(n, w).filter(d => !blocked(d, p, g)).slice(0, 17).forEach((d, x) => { const k = d + "|" + p; a.open[k] = g; if (n == 0 && (g == 1 || x < 8)) a.items[k] = { k: "class", c: `${g}-${i + 1}`, s: "s1" }; });
  });
  a.done[1] = 1;
  const put = (k, kind, c, t) => a.items[k] = { k: kind, c, t, h: 1, time: "" };
  put("2027-04-05|5", "pre", "", "2학년 사전협의"); put("2027-04-08|4", "pub", "2-1", ""); put("2027-04-12|5", "post", "", "2학년 사후협의");
  put("2027-05-24|5", "pre", "", "1학년 사전협의"); put("2027-05-27|4", "pub", "1-2", ""); put("2027-05-31|5", "post", "", "1학년 사후협의"); put("2027-04-16|3", "sub", "1-3", "");
  a.memos["2027-04-05"] = "2학년 수업참관 주간"; a.memos["2027-05-24"] = "1학년 수업참관 주간";
  const config = { year: 2027, start: TERM[0][0], end: TERM[0][1], start2: TERM[1][0], end2: TERM[1][1], grades: [3, 3, 3, 3, 3, 3], extra: [], sp: "특수반", locks: {}, base, lead: "t1", hasLead: true, confirmed: true, events: EVENTS,
    teachers: [["t1", "수석교사"], ["t2", "영어 전담"], ["t3", "체육 전담"], ["t4", "3·4학년 과학 전담"], ["t5", "5·6학년 과학 전담"]].map(([id, name]) => ({ id, name })) };
  // 저장 형식: 묶음 안의 객체는 [ ]로 감쌉니다 (index.html의 enc와 같음)
  const obj = v => v && typeof v == "object" && !Array.isArray(v);
  const enc = d => Object.fromEntries(Object.entries(d).map(([f, v]) => [f, obj(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, obj(x) ? [x] : x])) : v]));
  return Object.entries({ config, ...T }).map(([id, d]) => ({ id, data: () => enc(d) }));
}
