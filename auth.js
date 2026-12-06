/* =========================================================
   ZBroskiee — auth.js  (login / signup / google / reset / verify)
   ========================================================= */
import { auth } from "./firebase.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  sendEmailVerification,
  sendPasswordResetEmail,
  onAuthStateChanged,
  signOut,
  updateProfile,
  setPersistence,
  browserLocalPersistence,
  browserSessionPersistence
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: "select_account" });

/* ---------- HELPERS ---------- */
const $ = (id) => document.getElementById(id);

const panels = {
  login:  $("panel-login"),
  signup: $("panel-signup"),
  reset:  $("panel-reset"),
  verify: $("panel-verify")
};

function showPanel(name) {
  Object.entries(panels).forEach(([key, el]) => {
    el.classList.toggle("active", key === name);
  });
  const first = panels[name]?.querySelector("input");
  if (first && window.innerWidth > 820) setTimeout(() => first.focus(), 260);
}

const toastWrap = $("toasts");
function toast(message, type = "info", ms = 4500) {
  const el = document.createElement("div");
  el.className = "toast " + type;
  const dot = document.createElement("span");
  dot.className = "dot";
  const txt = document.createElement("span");
  txt.textContent = message;
  el.append(dot, txt);
  toastWrap.appendChild(el);
  requestAnimationFrame(() => el.classList.add("in"));
  setTimeout(() => {
    el.classList.remove("in");
    setTimeout(() => el.remove(), 350);
  }, ms);
}

function setBusy(btn, on) {
  if (!btn) return;
  btn.classList.toggle("busy", on);
  btn.disabled = on;
}

function friendly(err) {
  const map = {
    "auth/invalid-email": "That email address doesn't look valid.",
    "auth/user-not-found": "No account found with that email.",
    "auth/wrong-password": "Incorrect password. Try again.",
    "auth/invalid-credential": "Email or password is incorrect.",
    "auth/invalid-login-credentials": "Email or password is incorrect.",
    "auth/email-already-in-use": "That email is already registered. Try signing in.",
    "auth/weak-password": "Password must be at least 6 characters.",
    "auth/too-many-requests": "Too many attempts. Please wait a minute and retry.",
    "auth/popup-blocked": "Popup blocked — redirecting you to Google…",
    "auth/unauthorized-domain":
      "This domain isn't authorized. Add it in Firebase Console → Authentication → Settings → Authorized domains.",
    "auth/operation-not-allowed": "This sign-in method isn't enabled in Firebase Console.",
    "auth/network-request-failed": "Network error. Check your connection.",
    "auth/requires-recent-login": "Please sign in again to continue."
  };
  return map[err?.code] || err?.message || "Something went wrong. Please try again.";
}

/* password visibility */
document.querySelectorAll(".eye").forEach((btn) => {
  btn.addEventListener("click", () => {
    const input = $(btn.dataset.target);
    if (!input) return;
    const show = input.type === "password";
    input.type = show ? "text" : "password";
    btn.textContent = show ? "🙈" : "👁";
  });
});

/* panel navigation */
document.querySelectorAll("[data-goto]").forEach((btn) => {
  btn.addEventListener("click", () => showPanel(btn.dataset.goto));
});

/* password strength meter (no max length!) */
const signupPass = $("signupPass");
const meterBar   = $("meterBar");
const passHint   = $("passHint");
signupPass.addEventListener("input", () => {
  const v = signupPass.value;
  let score = 0;
  if (v.length >= 6) score++;
  if (v.length >= 10) score++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) score++;
  if (/\d/.test(v)) score++;
  if (/[^A-Za-z0-9]/.test(v)) score++;
  meterBar.style.width = Math.min(100, (score / 5) * 100) + "%";
  passHint.textContent =
    v.length === 0 ? "No maximum length — go wild 🔐"
    : v.length < 6 ? "At least 6 characters required"
    : score <= 2 ? "Weak — add numbers & symbols"
    : score === 3 ? "Okay — could be stronger"
    : score === 4 ? "Strong password 💪"
    : "Very strong 🔥";
});

/* ---------- EMAIL SIGN UP + VERIFICATION ---------- */
$("form-signup").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn   = $("btnSignup");
  const name  = $("signupName").value.trim();
  const email = $("signupEmail").value.trim();
  const pass  = signupPass.value;

  if (!email || !pass) return toast("Please fill in email and password.", "error");
  if (pass.length < 6) return toast("Password must be at least 6 characters.", "error");

  setBusy(btn, true);
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, pass);
    if (name) await updateProfile(cred.user, { displayName: name });
    await sendEmailVerification(cred.user);

    $("verifyEmail").textContent = email;
    showPanel("verify");
    toast("Verification email sent ✉️ Check your inbox.", "ok", 6000);
  } catch (err) {
    toast(friendly(err), "error");
  } finally {
    setBusy(btn, false);
  }
});

/* ---------- EMAIL LOGIN ---------- */
$("form-login").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn   = $("btnLogin");
  const email = $("loginEmail").value.trim();
  const pass  = $("loginPass").value;

  if (!email || !pass) return toast("Please enter your email and password.", "error");

  setBusy(btn, true);
  try {
    const persistence = $("remember").checked ? browserLocalPersistence : browserSessionPersistence;
    await setPersistence(auth, persistence);

    const cred = await signInWithEmailAndPassword(auth, email, pass);

    if (!cred.user.emailVerified) {
      await sendEmailVerification(cred.user).catch(() => {});
      $("verifyEmail").textContent = email;
      showPanel("verify");
      toast("Please verify your email before continuing.", "error", 6000);
      return;
    }
    location.replace("main.html");
  } catch (err) {
    toast(friendly(err), "error");
  } finally {
    setBusy(btn, false);
  }
});

/* ---------- GOOGLE ---------- */
async function googleSignIn(btn) {
  setBusy(btn, true);
  try {
    await signInWithPopup(auth, googleProvider);
  } catch (err) {
    if (
      err.code === "auth/popup-blocked" ||
      err.code === "auth/operation-not-supported-in-this-environment" ||
      err.code === "auth/cancelled-popup-request"
    ) {
      try { await signInWithRedirect(auth, googleProvider); return; }
      catch (e2) { toast(friendly(e2), "error"); }
    } else if (err.code !== "auth/popup-closed-by-user") {
      toast(friendly(err), "error");
    }
  } finally {
    setBusy(btn, false);
  }
}
$("btnGoogle1").addEventListener("click", () => googleSignIn($("btnGoogle1")));
$("btnGoogle2").addEventListener("click", () => googleSignIn($("btnGoogle2")));

getRedirectResult(auth).catch((err) => toast(friendly(err), "error"));

/* ---------- FORGOT PASSWORD ---------- */
$("form-reset").addEventListener("submit", async (e) => {
  e.preventDefault();
  const btn   = $("btnReset");
  const email = $("resetEmail").value.trim();
  if (!email) return toast("Enter your email address.", "error");

  setBusy(btn, true);
  try {
    await sendPasswordResetEmail(auth, email);
    toast("Reset link sent! Check your inbox 📩", "ok", 6000);
    showPanel("login");
  } catch (err) {
    toast(friendly(err), "error");
  } finally {
    setBusy(btn, false);
  }
});

/* ---------- VERIFY PANEL ACTIONS ---------- */
$("btnCheck").addEventListener("click", async () => {
  const btn = $("btnCheck");
  if (!auth.currentUser) { showPanel("login"); return; }
  setBusy(btn, true);
  try {
    await auth.currentUser.reload();
    if (auth.currentUser.emailVerified) {
      toast("Email verified! Welcome to ZBroskiee 🎉", "ok");
      setTimeout(() => location.replace("main.html"), 700);
    } else {
      toast("Not verified yet — check your inbox or spam folder.", "error");
    }
  } catch (err) {
    toast(friendly(err), "error");
  } finally {
    setBusy(btn, false);
  }
});

$("btnResend").addEventListener("click", async () => {
  const btn = $("btnResend");
  if (!auth.currentUser) return showPanel("login");
  setBusy(btn, true);
  try {
    await sendEmailVerification(auth.currentUser);
    toast("Verification email resent ✉️", "ok");
  } catch (err) {
    toast(friendly(err), "error");
  } finally {
    setBusy(btn, false);
  }
});

$("btnSignOutVerify").addEventListener("click", async () => {
  await signOut(auth).catch(() => {});
  showPanel("login");
  toast("Signed out.", "info", 2500);
});

/* ---------- AUTH STATE GATE ---------- */
onAuthStateChanged(auth, (user) => {
  if (!user) return;

  const isVerified =
    user.emailVerified ||
    user.providerData.some((p) => p.providerId === "google.com");

  if (isVerified) {
    location.replace("main.html");
  } else {
    $("verifyEmail").textContent = user.email || "your email";
    showPanel("verify");
  }
});

/* misc */
$("year").textContent = new Date().getFullYear();
showPanel("login");