// ─── Default Data Bootstrap ──────────────────────────────────────────────────

const DEFAULT_ADMIN_EMAIL = "admin@example.com";
const DEFAULT_ADMIN_PASSWORD = "Password123!";

function initStorage() {
  // Always ensure the default admin exists with correct credentials
  const accounts = JSON.parse(localStorage.getItem("accounts") || "[]");
  const adminIdx = accounts.findIndex(a => a.email === DEFAULT_ADMIN_EMAIL);
  if (adminIdx === -1) {
    accounts.push({
      fname: "Admin",
      lname: "Account",
      email: DEFAULT_ADMIN_EMAIL,
      password: DEFAULT_ADMIN_PASSWORD,
      role: "Admin",
      verified: true
    });
  } else {
    // Ensure password and role are always correct for the default admin
    accounts[adminIdx].password = DEFAULT_ADMIN_PASSWORD;
    accounts[adminIdx].role = "Admin";
    accounts[adminIdx].verified = true;
  }
  localStorage.setItem("accounts", JSON.stringify(accounts));

  if (!localStorage.getItem("departments")) {
    localStorage.setItem("departments", JSON.stringify([
      { name: "Engineering", description: "Software development team" },
      { name: "HR", description: "Human Resources" },
      { name: "Finance", description: "Finance and accounting" }
    ]));
  }

  if (!localStorage.getItem("employees")) {
    localStorage.setItem("employees", JSON.stringify([]));
  }

  if (!localStorage.getItem("requests")) {
    localStorage.setItem("requests", JSON.stringify([]));
  }
}

initStorage();

window.db = {
  get accounts() { return JSON.parse(localStorage.getItem("accounts")); },
  set accounts(v) { localStorage.setItem("accounts", JSON.stringify(v)); },

  get departments() { return JSON.parse(localStorage.getItem("departments")); },
  set departments(v) { localStorage.setItem("departments", JSON.stringify(v)); },

  get employees() { return JSON.parse(localStorage.getItem("employees")); },
  set employees(v) { localStorage.setItem("employees", JSON.stringify(v)); },

  get requests() { return JSON.parse(localStorage.getItem("requests")); },
  set requests(v) { localStorage.setItem("requests", JSON.stringify(v)); }
};

// ─── Auth Helpers ─────────────────────────────────────────────────────────────

function currentUser() {
  const raw = localStorage.getItem("currentUser");
  return raw ? JSON.parse(raw) : null;
}

function isAdmin() {
  const u = currentUser();
  return u && u.role === "Admin";
}

function requireAdmin(silent = false) {
  if (!isAdmin()) {
    if (!silent) alert("Access Denied: Admins only.");
    return false;
  }
  return true;
}

function setAuthState(isAuth, user) {
  const navLinks     = document.getElementById("navLinks");
  const userDropdown = document.getElementById("userDropdown");
  const adminDropdown = document.getElementById("adminDropdown");

  if (isAuth) {
    localStorage.setItem("auth_token", "logged_in");
    localStorage.setItem("currentUser", JSON.stringify(user));
    document.body.classList.remove("not-authenticated");
    document.body.classList.add("authenticated");

    navLinks.classList.add("hidden");

    if (user.role === "Admin") {
      document.body.classList.add("is-admin");
      userDropdown.classList.add("hidden");
      adminDropdown.classList.remove("hidden");
    } else {
      document.body.classList.remove("is-admin");
      adminDropdown.classList.add("hidden");
      userDropdown.classList.remove("hidden");
    }
  } else {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("currentUser");
    document.body.classList.remove("authenticated", "is-admin");
    document.body.classList.add("not-authenticated");

    navLinks.classList.remove("hidden");
    userDropdown.classList.add("hidden");
    adminDropdown.classList.add("hidden");
  }
}

// ─── Navigation ───────────────────────────────────────────────────────────────

const ALL_SECTIONS = [
  "dashboard", "register", "verify", "login",
  "profile", "requests", "departments", "employees", "accounts"
];

function hideAll() {
  ALL_SECTIONS.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.add("hidden");
  });
}

function showLogin()    { hideAll(); document.getElementById("login").classList.remove("hidden"); }
function showRegister() { hideAll(); document.getElementById("register").classList.remove("hidden"); }

function logout() {
  setAuthState(false);
  hideAll();
  document.getElementById("dashboard").classList.remove("hidden");
}

// ─── Register & Verify ────────────────────────────────────────────────────────

function registerUser(e) {
  e.preventDefault();
  const email    = document.getElementById("regEmail").value.trim();
  const password = document.getElementById("regPass").value.trim();

  if (password.length < 6) { alert("Password must be at least 6 characters."); return; }
  if (db.accounts.find(a => a.email === email)) { alert("Email already exists."); return; }

  const newUser = {
    fname:    document.getElementById("fname").value.trim(),
    lname:    document.getElementById("lname").value.trim(),
    email,
    password,
    role:     "User",
    verified: false
  };

  const accounts = db.accounts;
  accounts.push(newUser);
  db.accounts = accounts;

  localStorage.setItem("unverified_email", email);
  hideAll();
  document.getElementById("verify").classList.remove("hidden");
}

function simulateVerification() {
  const email    = localStorage.getItem("unverified_email");
  const accounts = db.accounts;
  const acc      = accounts.find(a => a.email === email);
  if (acc) { acc.verified = true; }
  db.accounts = accounts;
  alert("Email Verified! You can now log in.");
  showLogin();
}

// ─── Login ────────────────────────────────────────────────────────────────────

function loginUser(e) {
  e.preventDefault();
  const msgEl = document.getElementById("loginMessage");
  const email = document.getElementById("loginEmail").value;
  const pass  = document.getElementById("loginPass").value;
  const user  = db.accounts.find(a => a.email === email && a.password === pass);

  if (!user) {
    msgEl.textContent = "Invalid email or password.";
    msgEl.classList.remove("hidden");
    return;
  }
  if (!user.verified) {
    msgEl.textContent = "Please verify your email before logging in.";
    msgEl.classList.remove("hidden");
    return;
  }

  msgEl.classList.add("hidden");
  setAuthState(true, user);

  // Route based on role
  if (user.role === "Admin") {
    showAccounts();
  } else {
    showRequests();
  }
}

// ─── Profile ─────────────────────────────────────────────────────────────────

function renderProfile() {
  hideAll();
  const user = currentUser();
  document.getElementById("profile").classList.remove("hidden");
  document.getElementById("profileName").textContent  = user.fname + " " + user.lname;
  document.getElementById("profileEmail").textContent = user.email;
  document.getElementById("profileRole").textContent  = user.role;
  cancelEdit();
}

function showEditProfile() {
  const user = currentUser();
  document.getElementById("editFname").value = user.fname;
  document.getElementById("editLname").value = user.lname;
  document.getElementById("editPass").value  = "";
  document.getElementById("profileView").classList.add("hidden");
  document.getElementById("profileEdit").classList.remove("hidden");
}

function cancelEdit() {
  document.getElementById("profileEdit").classList.add("hidden");
  document.getElementById("profileView").classList.remove("hidden");
}

function saveProfile() {
  const user  = currentUser();
  const newPw = document.getElementById("editPass").value.trim();

  if (newPw !== "" && newPw.length < 6) { alert("Password must be at least 6 characters."); return; }

  user.fname = document.getElementById("editFname").value.trim();
  user.lname = document.getElementById("editLname").value.trim();
  if (newPw !== "") user.password = newPw;

  const accounts = db.accounts;
  const idx = accounts.findIndex(a => a.email === user.email);
  accounts[idx] = user;
  db.accounts = accounts;

  setAuthState(true, user);
  alert("Profile updated!");
  renderProfile();
}

// ─── Requests ─────────────────────────────────────────────────────────────────

function showRequests() {
  hideAll();
  const user = currentUser();
  document.getElementById("requests").classList.remove("hidden");
  document.getElementById("requestsHeading").textContent =
    user.role === "Admin" ? "All Requests" : "My Requests";
  renderRequests();
}

function openRequestModal() {
  document.getElementById("itemsContainer").innerHTML = "";
  addItemField();
  new bootstrap.Modal(document.getElementById("requestModal")).show();
}

function addItemField() {
  const container = document.getElementById("itemsContainer");
  const div = document.createElement("div");
  div.className = "d-flex mb-2 align-items-center gap-2";
  div.innerHTML = `
    <input class="form-control item-name" placeholder="Item name">
    <input type="number" value="1" min="1" class="form-control item-qty" style="width:90px">
    <button class="btn btn-danger btn-sm" onclick="this.parentElement.remove()">✕</button>
  `;
  container.appendChild(div);
}

function submitRequest() {
  const user  = currentUser();
  const type  = document.getElementById("reqType").value;
  const items = [];

  document.querySelectorAll("#itemsContainer .d-flex").forEach(row => {
    const name = row.querySelector(".item-name").value.trim();
    const qty  = row.querySelector(".item-qty").value;
    if (name !== "") items.push({ name, qty });
  });

  if (items.length === 0) { alert("Please add at least one item."); return; }

  const requests = db.requests;
  requests.push({
    id:     Date.now(),
    email:  user.email,
    name:   user.fname + " " + user.lname,
    type,
    items,
    status: "Pending"
  });
  db.requests = requests;

  bootstrap.Modal.getInstance(document.getElementById("requestModal")).hide();
  renderRequests();
}

function renderRequests() {
  const user     = currentUser();
  const requests = db.requests;
  const el       = document.getElementById("requestList");

  const filtered = user.role === "Admin"
    ? requests
    : requests.filter(r => r.email === user.email);

  if (filtered.length === 0) {
    el.innerHTML = "<p class='text-muted'>No requests found.</p>";
    return;
  }

  el.innerHTML = filtered.map(r => {
    const itemsHTML = r.items.map(i => `${i.name} (×${i.qty})`).join(", ");
    const submitter = user.role === "Admin"
      ? `<strong>Submitted by:</strong> ${r.name || r.email}<br>` : "";
    return `
      <div class="card mb-2">
        <div class="card-body">
          ${submitter}
          <strong>Type:</strong> ${r.type}<br>
          <strong>Items:</strong> ${itemsHTML}<br>
          <strong>Status:</strong> <span class="badge-pending">${r.status}</span>
        </div>
      </div>`;
  }).join("");
}

// ─── Departments (Admin only) ─────────────────────────────────────────────────

function showDepartments() {
  if (!requireAdmin()) return;
  hideAll();
  document.getElementById("departments").classList.remove("hidden");
  renderDepartments();
}

function renderDepartments() {
  const data  = db.departments;
  const tbody = document.getElementById("deptTable");
  tbody.innerHTML = data.length === 0
    ? `<tr><td colspan="3" class="text-muted">No departments yet.</td></tr>`
    : data.map((d, i) => `
        <tr>
          <td>${d.name}</td>
          <td>${d.description}</td>
          <td>
            <button class="btn btn-sm btn-primary me-1" onclick="editDepartment(${i})">Edit</button>
            <button class="btn btn-sm btn-danger" onclick="deleteDepartment(${i})">Delete</button>
          </td>
        </tr>`).join("");
}

function showDeptForm() { document.getElementById("deptForm").classList.remove("hidden"); }
function hideDeptForm() {
  document.getElementById("deptForm").classList.add("hidden");
  document.getElementById("deptName").value = "";
  document.getElementById("deptDesc").value = "";
}

function addDepartment() {
  const name = document.getElementById("deptName").value.trim();
  const desc = document.getElementById("deptDesc").value.trim();
  if (!name) { alert("Department name is required."); return; }

  const data = db.departments;
  data.push({ name, description: desc });
  db.departments = data;
  hideDeptForm();
  renderDepartments();
}

function deleteDepartment(index) {
  if (!confirm("Delete this department?")) return;
  const data = db.departments;
  data.splice(index, 1);
  db.departments = data;
  renderDepartments();
}

function editDepartment(index) {
  const data    = db.departments;
  const newName = prompt("Department Name:", data[index].name);
  if (newName === null) return;
  const newDesc = prompt("Description:", data[index].description);
  if (newDesc === null) return;
  data[index].name        = newName.trim();
  data[index].description = newDesc.trim();
  db.departments = data;
  renderDepartments();
}

// ─── Employees (Admin only) ───────────────────────────────────────────────────

let editingEmpIndex = null;

function showEmployees() {
  if (!requireAdmin()) return;
  hideAll();
  document.getElementById("employees").classList.remove("hidden");
  renderEmployees();
}

function populateDeptDropdown(selectId, selectedName = "") {
  const sel  = document.getElementById(selectId);
  const data = db.departments;
  sel.innerHTML = data.length === 0
    ? `<option value="">No departments</option>`
    : data.map(d => `<option value="${d.name}" ${d.name === selectedName ? "selected" : ""}>${d.name}</option>`).join("");
}

function showEmpForm(index = null) {
  editingEmpIndex = index;
  populateDeptDropdown("empDept");

  if (index !== null) {
    const emp = db.employees[index];
    document.getElementById("empFname").value    = emp.fname;
    document.getElementById("empLname").value    = emp.lname;
    document.getElementById("empEmail").value    = emp.email;
    document.getElementById("empPhone").value    = emp.phone;
    document.getElementById("empPosition").value = emp.position;
    populateDeptDropdown("empDept", emp.department);
  } else {
    ["empFname","empLname","empEmail","empPhone","empPosition"].forEach(id => {
      document.getElementById(id).value = "";
    });
  }

  document.getElementById("empForm").classList.remove("hidden");
}

function hideEmpForm() {
  document.getElementById("empForm").classList.add("hidden");
  editingEmpIndex = null;
}

function saveEmployee() {
  const emp = {
    fname:      document.getElementById("empFname").value.trim(),
    lname:      document.getElementById("empLname").value.trim(),
    email:      document.getElementById("empEmail").value.trim(),
    phone:      document.getElementById("empPhone").value.trim(),
    position:   document.getElementById("empPosition").value.trim(),
    department: document.getElementById("empDept").value
  };

  if (!emp.fname || !emp.lname) { alert("First and last name are required."); return; }

  const employees = db.employees;
  if (editingEmpIndex !== null) {
    employees[editingEmpIndex] = emp;
  } else {
    employees.push(emp);
  }
  db.employees = employees;
  hideEmpForm();
  renderEmployees();
}

function renderEmployees() {
  const data  = db.employees;
  const tbody = document.getElementById("empTable");
  tbody.innerHTML = data.length === 0
    ? `<tr><td colspan="6" class="text-muted">No employees yet.</td></tr>`
    : data.map((e, i) => `
        <tr>
          <td>${e.fname} ${e.lname}</td>
          <td>${e.email || "—"}</td>
          <td>${e.phone || "—"}</td>
          <td>${e.position || "—"}</td>
          <td>${e.department || "—"}</td>
          <td>
            <button class="btn btn-sm btn-primary me-1" onclick="showEmpForm(${i})">Edit</button>
            <button class="btn btn-sm btn-danger" onclick="deleteEmployee(${i})">Delete</button>
          </td>
        </tr>`).join("");
}

function deleteEmployee(index) {
  if (!confirm("Delete this employee?")) return;
  const employees = db.employees;
  employees.splice(index, 1);
  db.employees = employees;
  renderEmployees();
}

// ─── Accounts (Admin only) ────────────────────────────────────────────────────

function showAccounts() {
  if (!requireAdmin()) return;
  hideAll();
  document.getElementById("accounts").classList.remove("hidden");
  renderAccounts();
}

function renderAccounts() {
  const tbody = document.getElementById("accTable");
  tbody.innerHTML = db.accounts.map(a => `
    <tr>
      <td>${a.fname} ${a.lname}</td>
      <td>${a.email}</td>
      <td><span class="badge-${a.role.toLowerCase()}">${a.role}</span></td>
      <td>${a.verified ? "✅" : "❌"}</td>
      <td>
        <button class="btn btn-danger btn-sm"
          onclick="deleteAccount('${a.email}')"
          ${a.email === DEFAULT_ADMIN_EMAIL ? "disabled title='Cannot delete default admin'" : ""}>
          Delete
        </button>
      </td>
    </tr>`).join("");
}

function showAddForm() { document.getElementById("addAccountForm").classList.remove("hidden"); }
function hideAddForm() {
  document.getElementById("addAccountForm").classList.add("hidden");
  ["newFname","newLname","newEmail","newPass"].forEach(id => {
    document.getElementById(id).value = "";
  });
}

function addAccount() {
  const email = document.getElementById("newEmail").value.trim();
  if (!email) { alert("Email is required."); return; }
  if (db.accounts.find(a => a.email === email)) { alert("Email already exists."); return; }

  const accounts = db.accounts;
  accounts.push({
    fname:    document.getElementById("newFname").value.trim(),
    lname:    document.getElementById("newLname").value.trim(),
    email,
    password: document.getElementById("newPass").value,
    role:     document.getElementById("newRole").value,
    verified: true
  });
  db.accounts = accounts;
  hideAddForm();
  renderAccounts();
}

function deleteAccount(email) {
  if (email === DEFAULT_ADMIN_EMAIL) { alert("Cannot delete the default admin account."); return; }
  if (!confirm(`Delete account: ${email}?`)) return;
  db.accounts = db.accounts.filter(a => a.email !== email);
  renderAccounts();
}