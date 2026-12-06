 /* =========================================================
   ZBroskiee — main.js  (dashboard + logout guard)
   ========================================================= */
import { auth } from "./firebase.js";
import {
  onAuthStateChanged,
  signOut
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const $ = (id) => document.getElementById(id);

/* --- guard + render --- */
onAuthStateChanged(auth, (user) => {
  if (!user) {
    location.replace("index.html");
    return;
  }

  const name =
    user.displayName ||
    (user.email ? user.email.split("@")[0] : "Friend");

  $("uname").textContent  = name;
  $("uname2").textContent = name;
  $("uemail").textContent = user.email || "—";
  $("uid").textContent    = user.uid;

  const avatar = $("avatar");
  if (user.photoURL) {
    avatar.textContent = "";
    avatar.style.backgroundImage = `url("${user.photoURL}")`;
  } else {
    avatar.textContent = name.charAt(0).toUpperCase();
  }

  requestAnimationFrame(() => document.body.classList.add("ready"));
});

/* --- logout --- */
$("logout").addEventListener("click", async () => {
  const btn = $("logout");
  btn.classList.add("busy");
  btn.disabled = true;
  try {
    await signOut(auth);
    location.replace("index.html");
  } catch (e) {
    btn.classList.remove("busy");
    btn.disabled = false;
  }
});