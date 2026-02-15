// =========================
// LOCAL STORAGE DATABASE
// =========================
const STORAGE_KEY = "ipt_demo_v1";
window.db = {
    accounts: [],
    departments: []
};

// Load from localStorage or seed initial data
function loadFromStorage() {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
        window.db = JSON.parse(data);
    } else {
        // Seed admin + sample departments
        window.db = {
            accounts: [
                {
                    first: "Admin",
                    last: "User",
                    email: "admin@example.com",
                    password: "Password123!",
                    role: "admin",
                    verified: true
                }
            ],
            departments: [
                { id: 1, name: "Engineering" },
                { id: 2, name: "HR" }
            ],
            employees: [],
            requests: [],

            
        };
        saveToStorage();
    }
}

function saveToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(window.db));
}

// Remove any previously logged in user
localStorage.removeItem("logged_in_user");

loadFromStorage();

// =========================
// GLOBAL STATE
// =========================
let currentUser = null;

// =========================
// AUTH STATE HANDLER
// =========================
function setAuthState(isAuth, user = null) {
    const body = document.body;
    const dropdownBtn = document.getElementById("nav-username");

    if (isAuth) {
        currentUser = user;

        body.classList.remove("not-authenticated");
        body.classList.add("authenticated");

        // Admin mode?
        if (user.role === "admin") {
            body.classList.add("is-admin");
        } else {
            body.classList.remove("is-admin");
        }

        // Set username button text dynamically
        dropdownBtn.textContent = `${user.first || user.email} ▼`;

        // Show/hide admin links dynamically
        document.querySelectorAll(".role-admin").forEach(link => {
            link.style.display = user.role === "admin" ? "block" : "none";
        });

    } else {
        currentUser = null;
        body.classList.add("not-authenticated");
        body.classList.remove("authenticated", "is-admin");

        dropdownBtn.textContent = ""; // clear username

        // hide all admin links
        document.querySelectorAll(".role-admin").forEach(link => {
            link.style.display = "none";
        });
    }
}

// =========================
// AUTO LOGIN
// =========================
function autoLogin() {
    const savedUser = localStorage.getItem("logged_in_user");
    if (!savedUser) return;

    try {
        const user = JSON.parse(savedUser);
        const dbUser = window.db.accounts.find(a => a.email === user.email);
        if (dbUser) {
            setAuthState(true, dbUser);
        } else {
            localStorage.removeItem("logged_in_user");
        }
    } catch (err) {
        console.error("Failed to parse logged_in_user:", err);
        localStorage.removeItem("logged_in_user");
    }
}

// =========================
// NAVIGATION & ROUTER
// =========================
function navigateTo(hash) {
    window.location.hash = hash;
}

function handleRouting() {
    let hash = window.location.hash || "#/";
    let page = hash.replace("#/", "");

    if (page === "" || page === "/") {
        return navigateTo("/profile-page");
    }

    // Hide all pages
    document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));

    // Show the target page
    const targetPage = document.getElementById(`${page}-page`);
    if (targetPage) {
        targetPage.classList.add("active");
    } else {
        document.getElementById("home-page").classList.add("active");
    }

    if (page === "profile") {
        renderProfile();
    }


    // PROTECTED PAGES
    const protectedPages = ["profile", "requests"];
    const adminPages = ["employees", "accounts", "departments"];

    // Redirect if not logged in
    if (!currentUser) {
        if (protectedPages.includes(page) || adminPages.includes(page)) {
            return navigateTo("/");
        }
    }

    // Non-admin blocking
    if (currentUser && currentUser.role !== "admin") {
        if (adminPages.includes(page)) {
            return navigateTo("/");
        }
    }
}

// =========================
// NAVBAR UPDATE
// =========================
function updateNavVisibility() {
    const isLogged = currentUser !== null;
    const isAdmin = isLogged && currentUser.role === "admin";

    document.querySelectorAll(".role-logged-in").forEach(el =>
        el.style.display = isLogged ? "flex" : "none"
    );

    document.querySelectorAll(".role-logged-out").forEach(el =>
        el.style.display = !isLogged ? "flex" : "none"
    );

    document.querySelectorAll(".role-admin").forEach(el =>
        el.style.display = isAdmin ? "flex" : "none"
    );
}


// =========================
// REGISTER
// =========================
document.getElementById("registerForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const first = document.getElementById("regFirst").value.trim();
    const last = document.getElementById("regLast").value.trim();
    const email = document.getElementById("regEmail").value.trim().toLowerCase();
    const password = document.getElementById("regPassword").value;

    if (window.db.accounts.find(acc => acc.email === email)) {
        alert("Email is already registered.");
        return;
    }

    const newUser = {
        first,
        last,
        email,
        password,
        role: "user",
        verified: false
    };

    window.db.accounts.push(newUser);
    saveToStorage();
    localStorage.setItem("pending_verification", email);

    navigateTo("/verify-email");
});

// =========================
// EMAIL VERIFICATION
// =========================
document.getElementById("verifyBtn").addEventListener("click", function () {
    const email = localStorage.getItem("pending_verification");
    if (!email) return;

    let user = window.db.accounts.find(acc => acc.email === email);
    if (!user) return;

    user.verified = true;
    saveToStorage();
    localStorage.removeItem("pending_verification");

    alert("Email Verified! You may now login.");
    navigateTo("/login");
});

// =========================
// LOGIN
// =========================
document.getElementById("loginForm").addEventListener("submit", function (e) {
    e.preventDefault();

    const email = document.getElementById("loginEmail").value.trim().toLowerCase();
    const password = document.getElementById("loginPassword").value;

    const user = window.db.accounts.find(acc => acc.email === email && acc.password === password);

    if (!user) {
        alert("Invalid email or password.");
        return;
    }

    if (!user.verified) {
        alert("Your email is not verified.");
        return navigateTo("/verify-email");
    }

    setAuthState(true, user);
    navigateTo("/profile");
});

// =========================
// LOGOUT
// =========================
document.getElementById("logoutBtn").addEventListener("click", function () {
    setAuthState(false);
    navigateTo("/");
});

// =========================
// NAV DROPDOWN
// =========================
const dropdownBtn = document.getElementById("nav-username");
const dropdownMenu = document.getElementById("nav-dropdown-menu");

dropdownBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    dropdownMenu.style.display = dropdownMenu.style.display === "flex" ? "none" : "flex";
});

// Close dropdown if click outside
window.addEventListener("click", () => {
    dropdownMenu.style.display = "none";
});

// =========================
// INITIALIZE APP
// =========================
window.addEventListener("load", () => {
    autoLogin();          // restore login if any
    handleRouting();      // show correct page
    updateNavVisibility(); // update navbar
});

window.addEventListener("hashchange", () => {
    handleRouting();
    updateNavVisibility();
});
//MY PROFILE
function renderProfile() {
    if (!currentUser) return;

    const container = document.getElementById("profileContent");
    container.innerHTML = `
        <h2>${currentUser.firstName || currentUser.email} ${currentUser.lastName || ""}</h2>
        <table class="profile-table">
            <tr>
                <td class="label">Email:</td>
                <td class="value">${currentUser.email}</td>
            </tr>
            <tr>
                <td class="label">Role:</td>
                <td class="value">${currentUser.role.charAt(0).toUpperCase() + currentUser.role.slice(1)}</td>
            </tr>
        </table>
        <button class="btn-edit-profile" id="editProfileBtn">Edit Profile</button>
    `;

    // Add click handler for Edit Profile
    document.getElementById("editProfileBtn").addEventListener("click", () => {
        alert("Edit Profile functionality is not implemented yet!");
    });
}


// Elements
// ======== Elements ========
const addEmpBtn = document.getElementById("addEmployeeBtn");
const empForm = document.getElementById("employeeForm");
const cancelEmpBtn = document.getElementById("cancelEmployee");
const employeesTable = document.getElementById("employeesTable").querySelector("tbody");
const empId = document.getElementById("empId");
const empEmail = document.getElementById("empEmail");
const empPosition = document.getElementById("empPosition");
const empDept = document.getElementById("empDept");
const empHireDate = document.getElementById("empHireDate");

// ======== Populate Departments ========
function populateDeptOptions() {
    empDept.innerHTML = `<option value="">Select Department</option>`;
    window.db.departments.forEach(d => {
        const option = document.createElement("option");
        option.value = d.name;
        option.textContent = d.name;
        empDept.appendChild(option);
    });
}
populateDeptOptions();

// ======== Render Employees Table ========
function renderEmployees() {
    employeesTable.innerHTML = "";

    if (!window.db.employees || window.db.employees.length === 0) {
        // "No employees" row
        const row = document.createElement("tr");
        row.innerHTML = `<td colspan="6" style="text-align:center; color:#555;">No employees recorded yet.</td>`;
        employeesTable.appendChild(row);

        // Append the form row after "no employees"
        const formRow = document.createElement("tr");
        const td = document.createElement("td");
        td.colSpan = 6;
        td.appendChild(empForm); // move form into this row
        formRow.appendChild(td);
        employeesTable.appendChild(formRow);

        empForm.style.display = "none"; // hide initially
        return;
    }

    window.db.employees.forEach(emp => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${emp.id}</td>
            <td>${emp.email}</td>
            <td>${emp.position}</td>
            <td>${emp.dept}</td>
            <td>${emp.hireDate}</td>
            <td>
                <button class="btn" onclick="editEmployee('${emp.id}')">Edit</button>
                <button class="btn" onclick="deleteEmployee('${emp.id}')">Delete</button>
            </td>
        `;
        employeesTable.appendChild(row);
    });

    // Add form row at the end
    const formRow = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 6;
    td.appendChild(empForm);
    formRow.appendChild(td);
    employeesTable.appendChild(formRow);

    empForm.style.display = "none"; // hide initially
}

// ======== Show/Hide Form ========
addEmpBtn.addEventListener("click", () => {
    empForm.style.display = empForm.style.display === "none" ? "block" : "none";
    empForm.reset();
    empHireDate.valueAsDate = new Date();
});

// ======== Cancel Form ========
cancelEmpBtn.addEventListener("click", () => {
    empForm.style.display = "none";
});

// ======== Form Submit ========
empForm.addEventListener("submit", function(e) {
    e.preventDefault();

    const id = empId.value.trim();
    const email = empEmail.value.trim();
    const position = empPosition.value.trim();
    const dept = empDept.value;
    const hireDate = empHireDate.value;

    if (!id || !email || !position || !dept || !hireDate) {
        return alert("All fields are required.");
    }

    let existing = window.db.employees.find(emp => emp.id === id);
    if (existing) {
        existing.email = email;
        existing.position = position;
        existing.dept = dept;
        existing.hireDate = hireDate;
    } else {
        window.db.employees.push({ id, email, position, dept, hireDate });
    }

    saveToStorage();
    renderEmployees();
});

// Department Elements
const addDeptBtn = document.getElementById("addDeptBtn");
const deptForm = document.getElementById("departmentForm");
const cancelDept = document.getElementById("cancelDept");

const deptName = document.getElementById("deptName");
const deptDescription = document.getElementById("deptDescription");

function renderDepartments() {
    const tbody = document.querySelector("#departmentsTable tbody");
    tbody.innerHTML = "";

    if (!window.db.departments || window.db.departments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="3" style="text-align:center;">No departments created yet.</td></tr>`;
        return;
    }

    window.db.departments.forEach((dept, index) => {
        const row = document.createElement("tr");
        row.innerHTML = `
            <td>${dept.name}</td>
            <td>${dept.description}</td>
            <td>
                <button class="btn" onclick="editDepartment(${index})">Edit</button>
                <button class="btn" onclick="deleteDepartment(${index})">Delete</button>
            </td>
        `;
        tbody.appendChild(row);
    });
}
// Show form
addDeptBtn.addEventListener("click", () => {
    deptForm.style.display = "block";
    deptForm.reset();
});

// Hide form
cancelDept.addEventListener("click", () => {
    deptForm.style.display = "none";
});

// Render departments


// Handle Add/Edit Submit
deptForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const name = deptName.value.trim();
    const description = deptDescription.value.trim();

    if (!name || !description) {
        return alert("All fields are required.");
    }

    // Check if editing existing dept
    let existing = window.db.departments.find(d => d.name === name);

    if (existing) {
        existing.description = description;
    } else {
        window.db.departments.push({ name, description });
    }

    saveToStorage();
    renderDepartments();
    deptForm.style.display = "none";
});

// Edit Department
function editDepartment(index) {
    const dept = window.db.departments[index];

    deptForm.style.display = "block";

    deptName.value = dept.name;
    deptDescription.value = dept.description;
}

// Delete Department
function deleteDepartment(index) {
    if (!confirm("Delete this department?")) return;

    window.db.departments.splice(index, 1);
    saveToStorage();
    renderDepartments();
}

// Load on page load
window.addEventListener("load", renderDepartments);


// ---- ACCOUNT ELEMENTS ----
const addAccountBtn = document.getElementById("addAccountBtn");
const accountForm = document.getElementById("accountForm");
const cancelAccount = document.getElementById("cancelAccount");

// Form fields
const accFirstName = document.getElementById("accFirstName");
const accLastName = document.getElementById("accLastName");
const accEmail = document.getElementById("accEmail");
const accPassword = document.getElementById("accPassword");
const accRole = document.getElementById("accRole");
const accVerified = document.getElementById("accVerified");

// Keep track of edit index
let editIndex = null;

// ---- SHOW ADD FORM ----
addAccountBtn.addEventListener("click", () => {
    editIndex = null; // New entry
    accountForm.reset();
    accountForm.style.display = "block";
});

// ---- CANCEL BUTTON ----
cancelAccount.addEventListener("click", () => {
    accountForm.style.display = "none";
    editIndex = null;
});

// ---- RENDER ACCOUNTS TABLE ----
function renderAccounts() {
    const tbody = document.querySelector("#accountsTable tbody");
    tbody.innerHTML = "";

    if (!window.db.accounts || window.db.accounts.length === 0) {
        tbody.innerHTML =
            `<tr><td colspan="5" style="text-align:center; padding:10px;">No accounts found.</td></tr>`;
        return;
    }

    window.db.accounts.forEach((acc, index) => {
        const tr = document.createElement("tr");

        tr.innerHTML = `
            <td style="padding:10px;">${acc.firstName} ${acc.lastName}</td>
            <td style="padding:10px;">${acc.email}</td>
            <td style="padding:10px;">${acc.role}</td>
            <td style="padding:10px;">${acc.verified ? "✓" : ""}</td>
            <td style="padding:10px;">
                <button class="btn" onclick="editAccount(${index})">Edit</button>
                <button class="btn" onclick="resetPassword(${index})">Reset Password</button>
                <button class="btn" onclick="deleteAccount(${index})">Delete</button>
            </td>
        `;

        tbody.appendChild(tr);
    });
}

// ---- SAVE ACCOUNT (ADD OR EDIT) ----
accountForm.addEventListener("submit", function (e) {
    e.preventDefault();

    const acc = {
        firstName: accFirstName.value.trim(),
        lastName: accLastName.value.trim(),
        email: accEmail.value.trim(),
        password: accPassword.value.trim(),
        role: accRole.value,
        verified: accVerified.checked
    };

    if (!acc.firstName || !acc.lastName || !acc.email || !acc.password) {
        alert("All fields are required.");
        return;
    }

    if (editIndex !== null) {
        // UPDATE existing
        window.db.accounts[editIndex] = acc;
    } else {
        // ADD new
        window.db.accounts.push(acc);
    }

    saveToStorage();
    renderAccounts();

    accountForm.style.display = "none";
    editIndex = null;
});

// ---- EDIT ACCOUNT ----
function editAccount(index) {
    const acc = window.db.accounts[index];
    editIndex = index;

    accFirstName.value = acc.firstName;
    accLastName.value = acc.lastName;
    accEmail.value = acc.email;
    accPassword.value = acc.password;
    accRole.value = acc.role;
    accVerified.checked = acc.verified;

    accountForm.style.display = "block";
}

// ---- DELETE ACCOUNT ----
function deleteAccount(index) {
    if (!confirm("Delete this account?")) return;

    window.db.accounts.splice(index, 1);
    saveToStorage();
    renderAccounts();
}

// ---- RESET PASSWORD ----
function resetPassword(index) {
    const newPass = prompt("Enter new password:");
    if (!newPass) return;

    window.db.accounts[index].password = newPass;

    saveToStorage();
    alert("Password updated!");
}

// ---- LOAD ON PAGE START ----
window.addEventListener("load", () => {
    if (!window.db.accounts) window.db.accounts = [];
    renderAccounts();
});


document.getElementById("addAccountBtn").addEventListener("click", function () {
    document.getElementById("accountForm").style.display = "block";
});

document.getElementById("cancelAccount").addEventListener("click", function () {
    document.getElementById("accountForm").style.display = "none";
});


// ====== Elements ======
const reqType = document.getElementById("reqType");
const fieldsContainer = document.getElementById("requestFieldsContainer");
const requestModal = document.getElementById("requestModal");
const newRequestBtn = document.getElementById("newRequestBtn");
const closeRequestModal = document.getElementById("closeRequestModal");

// Open modal
newRequestBtn.addEventListener("click", () => {
    requestModal.style.display = "flex";

    // Optionally select a default type (e.g., Leave)
    reqType.value = "leave";
    renderFields(reqType.value);
});

// Close modal
closeRequestModal.addEventListener("click", () => {
    requestModal.style.display = "none";
    requestForm.reset();
    fieldsContainer.innerHTML = "";
});

// Render fields based on type
function renderFields(type) {
    fieldsContainer.innerHTML = "";

    if (type === "leave") {
        fieldsContainer.innerHTML = `
            <label>Start Date</label>
            <input type="date" id="leaveStartDate" class="input" required>
            <label>End Date</label>
            <input type="date" id="leaveEndDate" class="input" required>
            <label>Reason</label>
            <textarea id="leaveReason" class="input" placeholder="Reason for leave" required></textarea>
        `;
    } else if (type === "item") {
        fieldsContainer.innerHTML = `
            <div id="itemList">
                <label>Item 1</label>
                <input type="text" class="request-item input" placeholder="Item name" required>
            </div>
            <button type="button" id="addItemBtn" class="btn success" style="margin-top:5px;">+ Add Item</button>
        `;

        const addItemBtn = document.getElementById("addItemBtn");
        const itemList = document.getElementById("itemList");

        addItemBtn.addEventListener("click", () => {
            const count = itemList.querySelectorAll(".request-item").length + 1;
            const input = document.createElement("input");
            input.type = "text";
            input.className = "request-item input";
            input.placeholder = `Item ${count}`;
            input.required = true;
            itemList.appendChild(input);
        });
    }
}

// Update fields whenever type changes
reqType.addEventListener("change", () => {
    renderFields(reqType.value);
});

// Handle form submission
document.getElementById("requestForm").addEventListener("submit", (e) => {
    e.preventDefault();

    let requestData = { type: reqType.value };

    if (reqType.value === "leave") {
        requestData.startDate = document.getElementById("leaveStartDate").value;
        requestData.endDate = document.getElementById("leaveEndDate").value;
        requestData.reason = document.getElementById("leaveReason").value;
    } else if (reqType.value === "item") {
        requestData.items = Array.from(document.querySelectorAll(".request-item")).map(input => input.value);
    }

    console.log("New Request Submitted:", requestData);

    // Optionally save to localStorage or your global db
    // window.db.requests.push(requestData);
    // saveToStorage();

    alert("Request submitted!");
    requestModal.style.display = "none";
    requestForm.reset();
    fieldsContainer.innerHTML = "";
});

const getStartedBtn = document.getElementById("getStartedBtn");
if (getStartedBtn) {
    getStartedBtn.addEventListener("click", () => {
        navigateTo("/register-page");
    });
}
