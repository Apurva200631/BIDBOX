// BidBox - shared JavaScript for all website pages.
// This is a front-end demonstration. Data is saved in this browser only.

const getElement = (id) => document.getElementById(id);

function readData(key) {
    try {
        const savedData = JSON.parse(localStorage.getItem(key) || "[]");
        return Array.isArray(savedData) ? savedData : [];
    } catch (error) {
        return [];
    }
}

function saveData(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
}

function getCurrentUser() {
    try {
        return JSON.parse(localStorage.getItem("bidboxCurrentUser") || "null");
    } catch (error) {
        return null;
    }
}

function showMessage(id, message, isError = false) {
    const element = getElement(id);
    if (!element) return;

    element.textContent = message;
    element.classList.toggle("is-error", isError);
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, (character) => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    })[character]);
}

// -------------------- Theme --------------------
function updateThemeButton() {
    const button = getElement("themeButton");
    if (!button) return;

    const darkModeIsOn = document.body.classList.contains("dark-mode");
    const label = button.querySelector(".theme-label");
    const icon = button.querySelector(".theme-icon");

    if (label) label.textContent = darkModeIsOn ? "Light mode" : "Dark mode";
    if (icon) icon.textContent = darkModeIsOn ? "☀" : "☾";

    button.setAttribute("aria-pressed", String(darkModeIsOn));
    button.setAttribute("aria-label", darkModeIsOn ? "Switch to light mode" : "Switch to dark mode");
}

function applySavedTheme() {
    const savedTheme = localStorage.getItem("bidboxTheme") || "light";
    document.body.classList.toggle("dark-mode", savedTheme === "dark");
    updateThemeButton();
}

function toggleTheme() {
    const darkModeIsOn = document.body.classList.toggle("dark-mode");
    localStorage.setItem("bidboxTheme", darkModeIsOn ? "dark" : "light");
    updateThemeButton();
}

applySavedTheme();
getElement("themeButton")?.addEventListener("click", toggleTheme);

// -------------------- Navigation and account --------------------
const menuButton = getElement("menuButton");
const navLinks = getElement("navLinks");

menuButton?.addEventListener("click", () => {
    if (!navLinks) return;
    const isOpen = navLinks.classList.toggle("show-menu");
    menuButton.setAttribute("aria-expanded", String(isOpen));
});

const currentPage = window.location.pathname.split("/").pop() || "index.html";
const currentUser = getCurrentUser();
const protectedPages = ["index.html", "about.html", "services.html", "post-requirement.html", "dashboard.html"];

if (protectedPages.includes(currentPage) && !currentUser) {
    window.location.replace("login.html");
}

if (currentPage === "login.html" && currentUser) {
    window.location.replace("index.html");
}

getElement("logoutButton")?.addEventListener("click", () => {
    localStorage.removeItem("bidboxCurrentUser");
    window.location.href = "login.html";
});

// -------------------- Login and registration --------------------
getElement("loginTab")?.addEventListener("click", () => {
    getElement("loginForm")?.classList.remove("hidden");
    getElement("registerForm")?.classList.add("hidden");
    getElement("loginTab")?.classList.add("active");
    getElement("registerTab")?.classList.remove("active");
    getElement("loginTab")?.setAttribute("aria-selected", "true");
    getElement("registerTab")?.setAttribute("aria-selected", "false");
});

getElement("registerTab")?.addEventListener("click", () => {
    getElement("registerForm")?.classList.remove("hidden");
    getElement("loginForm")?.classList.add("hidden");
    getElement("registerTab")?.classList.add("active");
    getElement("loginTab")?.classList.remove("active");
    getElement("registerTab")?.setAttribute("aria-selected", "true");
    getElement("loginTab")?.setAttribute("aria-selected", "false");
});

getElement("registerForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const users = readData("bidboxUsers");
    const newUser = {
        name: getElement("registerName").value.trim(),
        email: getElement("registerEmail").value.trim().toLowerCase(),
        password: getElement("registerPassword").value,
        role: getElement("registerRole").value
    };

    if (users.some((user) => user.email === newUser.email)) {
        showMessage("registerMessage", "This email is already registered. Please login.", true);
        return;
    }

    users.push(newUser);
    saveData("bidboxUsers", users);
    event.target.reset();
    showMessage("registerMessage", "Account created successfully. You can now login.");
});

getElement("loginForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    const email = getElement("loginEmail").value.trim().toLowerCase();
    const password = getElement("loginPassword").value;
    const matchedUser = readData("bidboxUsers").find((user) => user.email === email && user.password === password);

    if (!matchedUser) {
        showMessage("loginMessage", "Incorrect email or password. Please try again.", true);
        return;
    }

    localStorage.setItem("bidboxCurrentUser", JSON.stringify({
        name: matchedUser.name,
        email: matchedUser.email,
        role: matchedUser.role
    }));
    window.location.href = "index.html";
});

// -------------------- Requirements and bids --------------------
function getRequirements() {
    return readData("bidboxRequirements");
}

function getBids() {
    return readData("bidboxBids");
}

function displayRequirements() {
    const list = getElement("requirementsList");
    if (!list) return;

    const requirements = getRequirements();
    if (requirements.length === 0) {
        list.innerHTML = '<p class="empty-message">No requirements have been posted yet. Be the first to add one.</p>';
        return;
    }

    list.innerHTML = requirements.map((requirement) => {
        const requirementBids = getBids().filter((bid) => bid.requirementId === Number(requirement.id));
        const bidForm = currentUser?.role === "Provider" ? `
            <form class="bid-form" data-requirement-id="${Number(requirement.id)}">
                <input name="amount" type="number" min="1" step="1" required placeholder="Your bid amount (₹)" aria-label="Your bid amount">
                <input name="details" type="text" maxlength="250" required placeholder="Describe your offer" aria-label="Describe your offer">
                <button class="primary-button" type="submit">Submit Bid</button>
            </form>` : "";

        const bidsForCustomer = currentUser?.role === "Customer" && requirement.customerEmail === currentUser.email
            ? `<div class="submitted-bids"><h4>Bids received (${requirementBids.length})</h4>${requirementBids.length
                ? requirementBids.map((bid) => `<p class="data-line"><span>${escapeHTML(bid.providerName)}</span><span>₹${Number(bid.amount).toLocaleString("en-IN")}</span><span>${escapeHTML(bid.details)}</span></p>`).join("")
                : '<p class="empty-message">No bids received yet.</p>'}</div>` : "";

        return `<article class="info-card">
            <h3>${escapeHTML(requirement.title)}</h3>
            <p>${escapeHTML(requirement.description)}</p>
            <p class="data-line"><span>Category: ${escapeHTML(requirement.category)}</span><span>City: ${escapeHTML(requirement.location)}</span></p>
            <p class="data-line"><span>Budget: ₹${Number(requirement.budget).toLocaleString("en-IN")}</span></p>
            ${bidForm}${bidsForCustomer}
        </article>`;
    }).join("");

    document.querySelectorAll(".bid-form").forEach((form) => form.addEventListener("submit", submitBid));
}

function submitBid(event) {
    event.preventDefault();
    if (currentUser?.role !== "Provider") return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const amount = Number(formData.get("amount"));
    const details = String(formData.get("details") || "").trim();
    if (!Number.isFinite(amount) || amount <= 0 || !details) return;

    const bids = getBids();
    const requirementId = Number(form.dataset.requirementId);
    const alreadyBid = bids.some((bid) => bid.requirementId === requirementId && bid.providerEmail === currentUser.email);
    if (alreadyBid) {
        alert("You have already submitted a bid for this requirement.");
        return;
    }

    bids.push({
        id: Date.now(), requirementId,
        providerName: currentUser.name,
        providerEmail: currentUser.email,
        amount, details
    });
    saveData("bidboxBids", bids);
    form.reset();
    alert("Your bid has been submitted successfully.");
}

displayRequirements();

// -------------------- Post a requirement --------------------
getElement("requirementForm")?.addEventListener("submit", (event) => {
    event.preventDefault();
    if (currentUser?.role !== "Customer") {
        showMessage("requirementMessage", "Only Customer accounts can post requirements.", true);
        return;
    }

    const requirements = getRequirements();
    requirements.push({
        id: Date.now(),
        title: getElement("reqTitle").value.trim(),
        category: getElement("reqCategory").value,
        description: getElement("reqDescription").value.trim(),
        location: getElement("reqLocation").value.trim(),
        budget: Number(getElement("reqBudget").value),
        customerName: currentUser.name,
        customerEmail: currentUser.email
    });
    saveData("bidboxRequirements", requirements);
    event.target.reset();
    showMessage("requirementMessage", "Your requirement has been published successfully.");
});

// -------------------- Dashboard --------------------
function displayDashboard() {
    if (currentPage !== "dashboard.html" || !currentUser) return;

    const allRequirements = getRequirements();
    const myRequirements = allRequirements.filter((item) => item.customerEmail === currentUser.email);
    const myBids = getBids().filter((item) => item.providerEmail === currentUser.email);

    const greeting = getElement("dashboardGreeting");
    if (greeting) greeting.textContent = `Welcome ${currentUser.name}. Account type: ${currentUser.role}.`;

    if (getElement("statRequirements")) getElement("statRequirements").textContent = myRequirements.length;
    if (getElement("statBids")) getElement("statBids").textContent = myBids.length;
    if (getElement("statOpen")) getElement("statOpen").textContent = myRequirements.length;

    const requirementList = getElement("myRequirements");
    if (requirementList) {
        requirementList.innerHTML = myRequirements.length ? myRequirements.map((item) => `
            <article class="content-panel"><h3>${escapeHTML(item.title)}</h3>
            <p class="data-line"><span>Category: ${escapeHTML(item.category)}</span><span>City: ${escapeHTML(item.location)}</span></p>
            <p class="data-line"><span>Budget: ₹${Number(item.budget).toLocaleString("en-IN")}</span></p></article>`).join("")
            : '<p class="empty-message">You have not posted any requirements yet.</p>';
    }

    const bidList = getElement("myBids");
    if (bidList) {
        bidList.innerHTML = myBids.length ? myBids.map((bid) => `
            <article class="content-panel"><h3>Bid Amount: ₹${Number(bid.amount).toLocaleString("en-IN")}</h3>
            <p>${escapeHTML(bid.details)}</p></article>`).join("")
            : '<p class="empty-message">You have not submitted any bids yet.</p>';
    }
}

displayDashboard();
