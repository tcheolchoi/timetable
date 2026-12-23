// Firebase 연결. index.html이 Claude 밖에서 열릴 때만 불러옵니다.
// 아래 설정값은 웹 앱에 공개되는 값입니다. 자료는 firestore.rules와 학교 입장 코드가 지킵니다.
import { initializeApp } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-app.js";
import { getAuth, signInAnonymously } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-auth.js";
import { initializeFirestore, collection, doc, getDocFromServer, onSnapshot, setDoc } from "https://www.gstatic.com/firebasejs/13.5.1/firebase-firestore.js";

const app = initializeApp({
  apiKey: "AIzaSyAOds7mpiXBLaK1SVmiMUXKPgtPdQ73EH4",
  authDomain: "timetable-fff5b.firebaseapp.com",
  projectId: "timetable-fff5b",
  storageBucket: "timetable-fff5b.firebasestorage.app",
  messagingSenderId: "903603150092",
  appId: "1:903603150092:web:153d15a3f12a9dd4287d29"
});
const auth = getAuth(app);
const fs = initializeFirestore(app, { ignoreUndefinedProperties: true });

const denied = e => /permission-denied/.test(e?.code || "");
const limit = (p, ms) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ code: "timeout" }), ms))]);

// 'ok' 들어갈 수 있음, 'code' 입장 코드 필요, 'auth' 익명 로그인 꺼짐, 'down' 연결 안 됨
export async function connect() {
  try {
    await limit(auth.authStateReady(), 10000);
    if (!auth.currentUser) await limit(signInAnonymously(auth), 15000);
    await limit(getDocFromServer(doc(fs, "tt", "config")), 15000);
    return "ok";
  } catch (e) {
    if (denied(e)) return "code";
    if (/operation-not-allowed|configuration-not-found|admin-restricted/.test(e?.code || "")) return "auth";
    return "down";
  }
}

// 입장 코드가 맞으면 이 기기를 등록합니다. true 맞음, false 틀림, 그 밖의 문제는 오류
export async function join(code) {
  try {
    await limit(setDoc(doc(fs, "members", auth.currentUser.uid), { code }), 15000);
    return true;
  } catch (e) {
    if (denied(e)) return false;
    throw e;
  }
}

// index.html이 쓰는 저장소 모양에 맞춘 연결
const wrap = p => p.catch(e => { throw { code: denied(e) ? "invalid_argument" : e?.code === "unavailable" ? "unavailable" : "failed" }; });
export const db = {
  collection: name => ({
    onSnapshot(next, fail) {
      let last = null;
      return onSnapshot(collection(fs, name), { includeMetadataChanges: true }, s => {
        const cached = s.metadata.fromCache;
        if (last === cached && !s.docChanges().length) return;
        last = cached;
        next({ docs: s.docs.map(d => ({ id: d.id, data: () => d.data() })), metadata: { fromCache: cached } });
      }, fail);
    }
  }),
  doc(path) {
    const ref = doc(fs, path);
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
