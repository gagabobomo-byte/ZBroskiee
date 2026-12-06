/* =========================================================
   ZBroskiee — firebase.js
   Shared Firebase initialization (imported by auth.js & main.js)
   ========================================================= */
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const firebaseConfig = {
  apiKey: "AIzaSyAF3Yd2ZkZ5cyGTbBD1w9tK1wWWN2ZB8FI",
  authDomain: "zbroskiee-a6b1c.firebaseapp.com",
  projectId: "zbroskiee-a6b1c",
  storageBucket: "zbroskiee-a6b1c.firebasestorage.app",
  messagingSenderId: "125904348140",
  appId: "1:125904348140:web:6d2b5ef88438ffd93356c9",
  measurementId: "G-G5MC4L4YLF"
};

export const app  = initializeApp(firebaseConfig);
export const auth = getAuth(app);
auth.languageCode = "en";