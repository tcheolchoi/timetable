// Firebase 연결. index.html이 Claude 밖에서 열릴 때만 불러옵니다.
// 학교마다 schools/{학교}/ 아래에 자료가 따로 있습니다. 주소의 ?s= 뒤가 학교입니다.
import { firebaseConfig, newCode } from "./config.js";
export { newCode };
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { initializeFirestore, collection, doc, getDocFromServer, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true });

const denied = e => /permission-denied/.test(e?.code || "");
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), ms))]);
const read = path => limit(getDocFromServer(doc(fs, path)), 15000);
const good = s => /^[a-z0-9]{4,12}$/.test(s || "") ? s : "";

// sid: 학교, ''이면 학교를 나누기 전의 자료. admin: 이 기기가 관리자인지. codes: 관리자에게만 있음
export const info = { sid: "", name: "", admin: false, codes: null };
let root = "";

// 'ok' 들어갈 수 있음, 'code' 입장 코드 필요, 'none' 없는 학교, 'stop' 사용 멈춤,
// 'auth' 익명 로그인 꺼짐, 'down' 연결 안 됨, 'go:학교' 그 학교 주소로 옮겨 가야 함
export async function connect(want) {
  try {
    await limit(auth.authStateReady(), 10000);
    if (!auth.currentUser) await limit(signInAnonymously(auth), 15000);
    info.sid = good(want); info.admin = false; info.codes = null;
    root = info.sid ? `schools/${info.sid}/` : "";
    if (!info.sid) {
      const home = await read("public/home").catch(e => { if (denied(e)) return null; throw e; });
      if (home?.exists() && good(home.data().s)) return "go:" + home.data().s;
      await read("tt/config");
      return "ok";
    }
    const sc = await read(`schools/${info.sid}`);
    if (!sc.exists()) return "none";
    info.name = String(sc.data().name || "");
    if (sc.data().state !== "active") return "stop";
    await read(root + "tt/config");
    await readCodes();
    return "ok";
  } catch (e) {
    if (denied(e)) return "code";
    if (/operation-not-allowed|configuration-not-found|admin-restricted/.test(e?.code || "")) return "auth";
    return "down";
  }
}

// 관리자 기기에서만 읽힙니다.
async function readCodes() {
  try { info.codes = (await read(root + "secret/codes")).data() || null; info.admin = !!info.codes; }
  catch (e) { if (!denied(e)) throw e; info.codes = null; info.admin = false; }
}

// 코드가 맞으면 이 기기를 등록합니다. true 맞음, false 틀림, 그 밖의 문제는 오류
export async function join(code) {
  // 붙임표나 대문자를 빼고 넣어도 되게
  for (const c of new Set([code, code.replace(/\s/g, "").toUpperCase(), code.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/(.{4})(?=.)/g, "$1-")])) {
    try {
      await limit(setDoc(doc(fs, root + "members", auth.currentUser.uid), { code: c }), 15000);
      if (info.sid) await readCodes();
      return true;
    } catch (e) { if (!denied(e)) throw e; }
  }
  return false;
}

// 관리자가 코드를 바꿉니다. 관리자 코드를 바꾸면 이 기기도 새 코드로 다시 등록합니다.
export async function setCodes(next) {
  await limit(setDoc(doc(fs, root + "secret/codes"), next), 15000);
  await limit(setDoc(doc(fs, root + "members", auth.currentUser.uid), { code: next.admin }), 15000);
  info.codes = next;
}
// 이 기기에서 관리자를 그만두고 일반 입장으로 돌아갑니다.
export async function leaveAdmin() {
  await limit(setDoc(doc(fs, root + "members", auth.currentUser.uid), { code: info.codes.join }), 15000);
  info.admin = false; info.codes = null;
}

// index.html이 쓰는 저장소 모양에 맞춘 연결
const wrap = p => p.catch(e => { throw { code: denied(e) ? "invalid_argument" : e?.code === "unavailable" ? "unavailable" : "failed" }; });
export const db = {
  collection: name => ({
    onSnapshot(next, fail) {
      let last = null;
      return onSnapshot(collection(fs, root + name), { includeMetadataChanges: true }, s => {
        const cached = s.metadata.fromCache;
        if (last === cached && !s.docChanges().length) return;
        last = cached;
        next({ docs: s.docs.map(d => ({ id: d.id, data: () => d.data() })), metadata: { fromCache: cached } });
      }, fail);
    }
  }),
  doc(path) {
    const ref = doc(fs, root + path);
    return {
      set: data => wrap(setDoc(ref, data)),
      update: data => wrap(setDoc(ref, data, { merge: true }))
    };
  }
};

export const downloads = {
  async save({ filename, data }) {
    const type = filename.endsWith(".html") ? "text/html;charset=utf-8" : "";
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
    return { status: "saved" };
  }
};
