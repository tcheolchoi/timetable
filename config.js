// Firebase 웹 앱 설정값. 원래 공개되는 값이며, 자료는 firestore.rules와 학교별 코드가 지킵니다.
export const firebaseConfig = {
  apiKey: "AIzaSyAOds7mpiXBLaK1SVmiMUXKPgtPdQ73EH4",
  authDomain: "timetable-fff5b.firebaseapp.com",
  projectId: "timetable-fff5b",
  storageBucket: "timetable-fff5b.firebasestorage.app",
  messagingSenderId: "903603150092",
  appId: "1:903603150092:web:153d15a3f12a9dd4287d29"
};

// 헷갈리는 글자(0 O 1 I L)를 뺀 코드
export function newCode(n) {
  const A = "ABCDEFGHJKMNPQRSTUVWXYZ23456789", r = new Uint32Array(n);
  crypto.getRandomValues(r);
  return [...r].map(x => A[x % A.length]).join("").replace(/(.{4})(?=.)/g, "$1-");
}
