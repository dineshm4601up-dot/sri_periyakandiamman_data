/**
 * Application entry point / Router / Shared UI helpers (Toast, Escape, App Shell).
 * Protected pages அனைத்திலும் பொதுவான Sidebar + Topbar shell இங்கு render ஆகிறது.
 */

const App = {
    menus: {
        ADMIN: [
            { icon: "🏠", label: "முகப்பு", href: "dashboard.html" },
            { icon: "👨‍👩‍👧‍👦", label: "குடும்பங்கள்", href: "families.html" },
            { icon: "👥", label: "குடும்ப உறுப்பினர்கள்", href: "families.html" },
            { icon: "📊", label: "பதிவுகள்", href: "families.html" },
            { icon: "👨‍💼", label: "முகவர்கள்", href: "agents.html" },
            { icon: "📈", label: "அறிக்கைகள்", href: "reports.html" },
            { icon: "⚙️", label: "அமைப்புகள்", href: "settings.html" }
        ],
        AGENT: [
            { icon: "🏠", label: "முகப்பு", href: "dashboard.html" },
            { icon: "➕", label: "புதிய குடும்பம் சேர்", href: "family-form.html" },
            { icon: "📋", label: "என் பதிவுகள்", href: "families.html" }
        ]
    },

    escapeHtml(str) {
        const div = document.createElement("div");
        div.textContent = str == null ? "" : String(str);
        return div.innerHTML;
    },

    /** type: "success" | "danger" | "warning" | "info"(default) */
    showToast(message, type = "info") {
        let container = document.querySelector(".toast-container");
        if (!container) {
            container = document.createElement("div");
            container.className = "toast-container";
            document.body.appendChild(container);
        }
        const toast = document.createElement("div");
        toast.className = `toast${type !== "info" ? " toast-" + type : ""}`;
        toast.textContent = message;
        container.appendChild(toast);
        setTimeout(() => toast.remove(), 3500);
    },

    /** index.html-ல் அழைக்கப்படும்: session நிலையை பொறுத்து சரியான page-க்கு அனுப்பும் */
    init() {
        const user = Auth.getCurrentUser();
        window.location.href = user ? "dashboard.html" : "login.html";
    },

    /**
     * Protected pages அனைத்திலும் பொதுவான Sidebar + Topbar shell.
     * { rootId, mainId, user, pageTitle } → main content container element-ஐ திருப்பும்.
     */
    renderShell({ rootId, mainId, user, pageTitle }) {
        const root = document.getElementById(rootId);
        if (!root) return null;

        const menuItems = this.menus[user.role] || [];
        const roleLabel = user.role === "ADMIN" ? "நிர்வாகி" : "தரவு பதிவு முகவர்";
        const currentPage = location.pathname.split("/").pop() || "dashboard.html";
        const safeName = this.escapeHtml(user.name);

        root.innerHTML = `
            <div class="sidebar-backdrop" id="sidebarBackdrop"></div>
            <div class="app-shell">
                <aside class="sidebar" id="sidebar">
                    <div class="sidebar-brand">
                        <div class="temple-icon">🛕</div>
                        <div class="brand-text">
                            <div class="brand-title">ஸ்ரீ பெரியகாண்டியம்மன் கோவில்</div>
                            <div class="brand-subtitle">அவல்பூந்துறை, ஈரோடு.</div>
                        </div>
                    </div>
                    <nav class="sidebar-nav">
                        ${menuItems
                            .map(
                                (m) => `
                            <a class="sidebar-nav-item${m.href === currentPage ? " active" : ""}" href="${m.href}">
                                <span class="icon">${m.icon}</span><span>${m.label}</span>
                            </a>`
                            )
                            .join("")}
                    </nav>
                    <div class="sidebar-footer">
                        <div class="sidebar-nav-item" id="logoutBtn">
                            <span class="icon">🚪</span><span>வெளியேறு</span>
                        </div>
                    </div>
                </aside>
                <div class="main-area">
                    <header class="topbar">
                        <div class="flex items-center gap-3">
                            <button class="sidebar-toggle" id="sidebarToggle" aria-label="menu">☰</button>
                            <div class="topbar-title">${this.escapeHtml(pageTitle || "")}</div>
                        </div>
                        <div class="topbar-actions">
                            <span class="badge badge-info">${roleLabel}</span>
                            <span class="text-secondary">${safeName}</span>
                        </div>
                    </header>
                    <main class="main-content" id="${mainId}"></main>
                </div>
            </div>
        `;

        document.getElementById("logoutBtn").addEventListener("click", () => Auth.logout());

        const sidebar = document.getElementById("sidebar");
        const backdrop = document.getElementById("sidebarBackdrop");
        const toggleBtn = document.getElementById("sidebarToggle");
        toggleBtn.addEventListener("click", () => {
            sidebar.classList.toggle("open");
            backdrop.classList.toggle("open");
        });
        backdrop.addEventListener("click", () => {
            sidebar.classList.remove("open");
            backdrop.classList.remove("open");
        });

        return document.getElementById(mainId);
    }
};
