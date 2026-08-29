/**
 * Authenticated App Shell (Sidebar + Topbar) + Dashboard content.
 * Role-அடிப்படையிலான sidebar menu இங்கு render செய்யப்படுகிறது.
 * புள்ளிவிவர cards (stat-card) STEP 4/5-ல் சேர்க்கப்படும்.
 */

const Dashboard = {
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

    init() {
        const user = Auth.requireAuth();
        if (!user) return;
        this.renderShell(user);
    },

    renderShell(user) {
        const root = document.getElementById("dashboard-root");
        if (!root) return;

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
                            <div class="topbar-title">முகப்பு</div>
                        </div>
                        <div class="topbar-actions">
                            <span class="badge badge-info">${roleLabel}</span>
                            <span class="text-secondary">${safeName}</span>
                        </div>
                    </header>
                    <main class="main-content" id="dashboardMain">
                        <div class="card" style="max-width:520px;">
                            <div class="card-header"><h3 class="card-title">வணக்கம், ${safeName} 🙏</h3></div>
                            <p>நீங்கள் <strong>${roleLabel}</strong> ஆக வெற்றிகரமாக உள்நுழைந்துள்ளீர்கள்.</p>
                            <p class="helper-text">Dashboard புள்ளிவிவரங்கள் மற்றும் முழு menu functionality STEP 4/5-ல் சேர்க்கப்படும்.</p>
                        </div>
                    </main>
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
    }
};
