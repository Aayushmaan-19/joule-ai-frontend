import {
  EmailAuthProvider,
  GoogleAuthProvider,
  reauthenticateWithCredential,
  reauthenticateWithPopup,
  signOut
} from "firebase/auth";

import { auth } from "../auth/firebase.js";
import { forgotPassword } from "../auth/forgotPassword.js";
import { deleteAccount } from "../api/accountService.js";
import { deleteAllSessions } from "../chat/chatHistory.js";

/* =========================================================
   Settings → Account: sign-in details, password reset, and
   account deletion (with its confirmation dialog).
========================================================= */

const $ = id => document.getElementById(id);

const stEmail = $("stEmail");
const stMethod = $("stMethod");
const stResetPw = $("stResetPw");
const stResetMsg = $("stResetMsg");

const overlay = $("deleteAccountOverlay");
const daPasswordField = $("daPasswordField");
const daPassword = $("daPassword");
const daGoogleNote = $("daGoogleNote");
const daConfirm = $("daConfirm");
const daError = $("daError");
const daCancel = $("daCancel");
const daConfirmBtn = $("daConfirmBtn");

const CONFIRM_WORD = "DELETE";

const usesPassword = user => user.providerData.some(p => p.providerId === "password");

/** Fills the Account pane for the signed-in person. Called each time Settings opens. */
export function renderAccountPane() {
  const user = auth.currentUser;
  const password = usesPassword(user);

  stEmail.textContent = user.email || "";
  stMethod.textContent = password ? "Email & password" : "Google";
  stResetPw.classList.toggle("hidden", !password);

  stResetMsg.textContent = "";
  stResetMsg.classList.remove("pf-msg-error");
}

/* ---------- change password: a reset link by email ---------- */

stResetPw.addEventListener("click", async () => {
  stResetPw.disabled = true;
  stResetMsg.classList.remove("pf-msg-error");
  stResetMsg.textContent = "Sending…";

  const { success, error } = await forgotPassword(auth.currentUser.email);

  stResetPw.disabled = false;
  stResetMsg.classList.toggle("pf-msg-error", !success);
  stResetMsg.textContent = success
    ? `We sent a reset link to ${auth.currentUser.email}.`
    : error;
});

/* ---------- delete account ---------- */

function updateConfirmEnabled() {
  const typed = daConfirm.value === CONFIRM_WORD;
  const hasPassword = !usesPassword(auth.currentUser) || daPassword.value.length > 0;

  daConfirmBtn.disabled = !(typed && hasPassword);
}

function setBusy(busy) {
  daConfirmBtn.disabled = busy;
  daCancel.disabled = busy;
  daConfirmBtn.textContent = busy ? "Deleting…" : "Delete forever";
}

function showError(message) {
  daError.textContent = message;
  daError.classList.remove("hidden");
}

function openDialog() {
  const password = usesPassword(auth.currentUser);

  daPassword.value = "";
  daConfirm.value = "";
  daError.classList.add("hidden");
  daPasswordField.classList.toggle("hidden", !password);
  daGoogleNote.classList.toggle("hidden", password);
  setBusy(false);
  updateConfirmEnabled();

  overlay.classList.remove("hidden");
  (password ? daPassword : daConfirm).focus();
}

function closeDialog() {
  overlay.classList.add("hidden");
  $("deleteAccountBtn").focus();
}

const REAUTH_ERRORS = {
  "auth/invalid-credential": "That password isn't right.",
  "auth/wrong-password": "That password isn't right.",
  "auth/too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "auth/popup-closed-by-user": "Google confirmation was cancelled.",
  "auth/cancelled-popup-request": "Google confirmation was cancelled."
};

async function confirmDelete() {
  const user = auth.currentUser;

  setBusy(true);
  daError.classList.add("hidden");

  try {
    // Deleting is irreversible, so sign in again right before it; the backend rejects older sign-ins.
    if (usesPassword(user)) {
      await reauthenticateWithCredential(user, EmailAuthProvider.credential(user.email, daPassword.value));
    } else {
      await reauthenticateWithPopup(user, new GoogleAuthProvider());
    }

    await deleteAccount();
  } catch (err) {
    showError(REAUTH_ERRORS[err.code] || err.message);
    setBusy(false);
    updateConfirmEnabled();
    return;
  }

  // The account is gone. Remove this device's chats, drop the stale session and
  // reload so nothing keeps listening for a user that no longer exists.
  deleteAllSessions();
  await signOut(auth).catch(() => {});
  window.location.replace("/");
}

$("deleteAccountBtn").addEventListener("click", openDialog);
daCancel.addEventListener("click", closeDialog);
daConfirmBtn.addEventListener("click", confirmDelete);
daPassword.addEventListener("input", updateConfirmEnabled);
daConfirm.addEventListener("input", updateConfirmEnabled);

overlay.addEventListener("click", e => {
  if (e.target === overlay && !daCancel.disabled) closeDialog();
});

document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !overlay.classList.contains("hidden") && !daCancel.disabled) {
    e.stopPropagation();
    closeDialog();
  }
}, true);
