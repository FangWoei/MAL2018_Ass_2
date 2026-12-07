"use strict";

const $ = (id) => document.getElementById(id);
const VIEWS = ["view-login", "view-create", "view-profile", "view-edit"];

// label, key in the profile JSON
const DETAILS = [
  ["Username", "Username"],
  ["Email", "Email"],
  ["First name", "FirstName"],
  ["Last name", "LastName"],
  ["About me", "AboutMe"],
  ["Location", "Location"],
  ["Height (cm)", "HeightCm"],
  ["Weight (kg)", "WeightKg"],
  ["Unit preference", "UnitPreference"],
  ["Activity time", "ActivityTimePreference"],
  ["Role", "RoleName"],
  ["Joined", "DateJoined"],
  ["Favourite activities", "FavouriteActivities"],
  ["Saved trails", "SavedTrailCount"],
];

// request field, profile JSON key, kind (edit form id is "e-" + request field)
const EDIT_FIELDS = [
  ["username", "Username", "text"],
  ["firstName", "FirstName", "text"],
  ["lastName", "LastName", "text"],
  ["aboutMe", "AboutMe", "text"],
  ["location", "Location", "text"],
  ["heightCm", "HeightCm", "int"],
  ["weightKg", "WeightKg", "int"],
  ["unitPreference", "UnitPreference", "text"],
  ["activityTimePreference", "ActivityTimePreference", "text"],
];

// ---------- helpers ----------
function showView(id) {
  VIEWS.forEach((v) => {
    $(v).hidden = v !== id;
  });
  $("logout").hidden = id === "view-login";
  say("");
}

function say(text, isError = false) {
  const box = $("message");
  box.textContent = text; // textContent, never innerHTML
  box.className = isError ? "error" : "";
  box.hidden = !text;
}

async function api(method, path, body) {
  const headers = {};
  const token = sessionStorage.getItem("token");
  if (body !== undefined) headers["Content-Type"] = "application/json";
  if (token) headers["Authorization"] = "Bearer " + token;

  let res;
  try {
    res = await fetch(path, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch (err) {
    throw new Error("Cannot reach the server");
  }
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      // token expired or invalid
      logout("Your session has ended. Please log in again.");
    }
    throw new Error((data && data.error) || "Request failed");
  }
  return data;
}

// ---------- session ----------
function saveSession(token, me) {
  sessionStorage.setItem("token", token);
  sessionStorage.setItem("me", JSON.stringify(me));
}

function getMe() {
  try {
    return JSON.parse(sessionStorage.getItem("me"));
  } catch (e) {
    return null;
  }
}

function logout(text = "") {
  sessionStorage.clear();
  $("login-form").reset();
  showView("view-login");
  say(text);
}

// ---------- my profile ----------
function renderProfile(profile) {
  const list = $("profile-details");
  list.replaceChildren();
  for (const [label, key] of DETAILS) {
    const term = document.createElement("dt");
    const value = document.createElement("dd");
    term.textContent = label;
    value.textContent =
      profile[key] == null || profile[key] === "" ? "-" : String(profile[key]);
    list.append(term, value);
  }
}

async function loadProfile() {
  try {
    const profile = await api("GET", "/profile");
    renderProfile(profile);
    showView("view-profile");
    return profile;
  } catch (err) {
    if (sessionStorage.getItem("token")) say(err.message, true);
    return null;
  }
}

function startPage() {
  const me = getMe();
  if (!sessionStorage.getItem("token") || !me) {
    showView("view-login");
  } else if (me.hasProfile) {
    loadProfile();
  } else {
    showView("view-create");
  }
}

// ---------- events ----------
$("login-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button");
  button.disabled = true;
  try {
    const login = await api("POST", "/login", {
      email: $("email").value.trim(),
      password: $("password").value,
    });
    saveSession(login.token, {
      hasProfile: login.hasProfile,
      username: login.username,
      role: login.role,
    });
    $("login-form").reset();
    startPage();
  } catch (err) {
    say(err.message, true);
  } finally {
    button.disabled = false;
  }
});

$("create-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button");
  button.disabled = true;
  const body = { username: $("c-username").value.trim() };
  const first = $("c-firstName").value.trim();
  const last = $("c-lastName").value.trim();
  if (first) body.firstName = first;
  if (last) body.lastName = last;
  try {
    const created = await api("POST", "/profile", body);
    // The server returns a new token that now includes the profile ID
    saveSession(created.token, {
      hasProfile: true,
      username: body.username,
      role: "User",
    });
    $("create-form").reset();
    await loadProfile();
    say("Profile created.");
  } catch (err) {
    say(err.message, true);
  } finally {
    button.disabled = false;
  }
});

$("edit-btn").addEventListener("click", async () => {
  try {
    const profile = await api("GET", "/profile");
    for (const [field, key] of EDIT_FIELDS) {
      $("e-" + field).value = profile[key] == null ? "" : profile[key];
    }
    showView("view-edit");
  } catch (err) {
    say(err.message, true);
  }
});

$("cancel-edit").addEventListener("click", () => loadProfile());

$("edit-form").addEventListener("submit", async (event) => {
  event.preventDefault();
  const button = event.target.querySelector("button[type=submit]");
  button.disabled = true;
  const body = {};
  for (const [field, , kind] of EDIT_FIELDS) {
    const raw = $("e-" + field).value.trim();
    if (raw === "") continue; // empty = leave unchanged
    body[field] = kind === "int" ? Number(raw) : raw;
  }
  try {
    const updated = await api("PUT", "/profile", body);
    renderProfile(updated);
    showView("view-profile");
    say("Profile updated.");
  } catch (err) {
    say(err.message, true);
  } finally {
    button.disabled = false;
  }
});

$("delete-btn").addEventListener("click", async () => {
  if (!confirm("Delete your profile and all its data? This cannot be undone."))
    return;
  try {
    await api("DELETE", "/profile");
    logout("Your profile was deleted.");
  } catch (err) {
    say(err.message, true);
  }
});

$("logout").addEventListener("click", () => logout());

// ---------- start ----------
startPage();
