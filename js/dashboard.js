/**
 * Admin மற்றும் Agent Dashboard content.
 * Sidebar + Topbar shell App.renderShell()-ஆல் handle செய்யப்படுகிறது.
 */

const Dashboard = {
    init() {
        const user = Auth.requireAuth();
        if (!user) return;

        const main = App.renderShell({
            rootId: "dashboard-root",
            mainId: "dashboardMain",
            user,
            pageTitle: "முகப்பு"
        });
        if (!main) return;

        if (user.role === "ADMIN") {
            this.loadAdminHome(user);
        } else {
            this.loadAgentHome(user);
        }
    },

    statDefs: [
        { key: "totalTempleHouses", icon: "🛕", label: "மொத்த கோவில் வீடுகள்" },
        { key: "totalFamilies", icon: "👨‍👩‍👧‍👦", label: "மொத்த பதிவு செய்யப்பட்ட குடும்பங்கள்" },
        { key: "totalMembers", icon: "👥", label: "மொத்த குடும்ப உறுப்பினர்கள்" },
        { key: "todayFamilies", icon: "📅", label: "இன்று பதிவு செய்யப்பட்ட குடும்பங்கள்" },
        { key: "weekFamilies", icon: "🗓️", label: "இந்த வார பதிவு செய்யப்பட்ட குடும்பங்கள்" },
        { key: "monthFamilies", icon: "📆", label: "இந்த மாத பதிவு செய்யப்பட்ட குடும்பங்கள்" }
    ],

    async loadAdminHome(user) {
        const main = document.getElementById("dashboardMain");
        main.innerHTML = `
            <div class="page-header"><h1>முகப்பு</h1></div>
            <div class="flex items-center justify-center" style="padding: var(--space-10) 0;">
                <div class="spinner spinner-lg"></div>
            </div>
        `;

        try {
            const result = await API.getDashboard();
            if (!result.success) {
                main.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>புள்ளிவிவரங்களை ஏற்ற முடியவில்லை.</p></div>`;
                return;
            }
            this.renderAdminStats(result.data);
        } catch (err) {
            main.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.</p></div>`;
        }
    },

    renderAdminStats(data) {
        const main = document.getElementById("dashboardMain");
        const statsHtml = this.statDefs
            .map(
                (s) => `
            <div class="stat-card">
                <div class="stat-icon">${s.icon}</div>
                <div class="stat-value">${App.escapeHtml(data[s.key])}</div>
                <div class="stat-label">${s.label}</div>
            </div>`
            )
            .join("");

        const agentRows = (data.agentStats || [])
            .map(
                (a) => `
            <tr>
                <td>${App.escapeHtml(a.agentName)}</td>
                <td>${App.escapeHtml(a.count)}</td>
            </tr>`
            )
            .join("");

        main.innerHTML = `
            <div class="page-header"><h1>முகப்பு</h1></div>
            <div class="stats-grid">${statsHtml}</div>
            <div class="card">
                <div class="card-header"><h3 class="card-title">முகவர் வாரியான பதிவு எண்ணிக்கை</h3></div>
                <div class="table-wrap">
                    <table>
                        <thead>
                            <tr><th>முகவர் பெயர்</th><th>பதிவு செய்த குடும்பங்கள்</th></tr>
                        </thead>
                        <tbody>${agentRows || '<tr><td colspan="2" class="text-center text-secondary">தரவு இல்லை</td></tr>'}</tbody>
                    </table>
                </div>
            </div>
        `;
    },

    agentStatDefs: [
        { key: "myTotalFamilies", icon: "👨‍👩‍👧‍👦", label: "மொத்த பதிவு செய்யப்பட்ட குடும்பங்கள்" },
        { key: "myTotalMembers", icon: "👥", label: "மொத்த குடும்ப உறுப்பினர்கள்" },
        { key: "myTodayFamilies", icon: "📅", label: "இன்று பதிவு செய்யப்பட்ட குடும்பங்கள்" },
        { key: "myWeekFamilies", icon: "🗓️", label: "இந்த வார பதிவு செய்யப்பட்ட குடும்பங்கள்" },
        { key: "myMonthFamilies", icon: "📆", label: "இந்த மாத பதிவு செய்யப்பட்ட குடும்பங்கள்" }
    ],

    async loadAgentHome(user) {
        const main = document.getElementById("dashboardMain");
        main.innerHTML = `
            <div class="page-header">
                <h1>முகப்பு</h1>
                <a href="family-form.html" class="btn btn-primary">➕ புதிய குடும்பத்தை பதிவு செய்தல்</a>
            </div>
            <div class="flex items-center justify-center" style="padding: var(--space-10) 0;">
                <div class="spinner spinner-lg"></div>
            </div>
        `;

        try {
            const result = await API.getAgentDashboard(user.agentId);
            if (!result.success) {
                main.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>புள்ளிவிவரங்களை ஏற்ற முடியவில்லை.</p></div>`;
                return;
            }
            this.renderAgentStats(user, result.data);
        } catch (err) {
            main.innerHTML = `<div class="empty-state"><div class="empty-icon">⚠️</div><p>பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்.</p></div>`;
        }
    },

    renderAgentStats(user, data) {
        const main = document.getElementById("dashboardMain");
        const statsHtml = this.agentStatDefs
            .map(
                (s) => `
            <div class="stat-card">
                <div class="stat-icon">${s.icon}</div>
                <div class="stat-value">${App.escapeHtml(data[s.key])}</div>
                <div class="stat-label">${s.label}</div>
            </div>`
            )
            .join("");

        const recentFamilies = data.recentFamilies || [];
        const recentRows = recentFamilies
            .map(
                (f) => `
            <tr>
                <td>${App.escapeHtml(f.familyId)}</td>
                <td>${App.escapeHtml(f.headName)}</td>
                <td>${App.escapeHtml(f.templeHouse)}</td>
                <td>${App.escapeHtml(f.membersCount)}</td>
                <td>${App.escapeHtml(f.date)}</td>
                <td>
                    <a class="btn btn-sm btn-secondary" href="family-details.html?id=${encodeURIComponent(f.familyId)}">காண்க</a>
                    <a class="btn btn-sm btn-ghost" href="family-form.html?id=${encodeURIComponent(f.familyId)}&mode=edit">திருத்து</a>
                </td>
            </tr>`
            )
            .join("");

        main.innerHTML = `
            <div class="page-header">
                <h1>முகப்பு</h1>
                <a href="family-form.html" class="btn btn-primary">➕ புதிய குடும்பத்தை பதிவு செய்தல்</a>
            </div>
            <div class="stats-grid">${statsHtml}</div>

            <div class="search-bar">
                <input type="search" id="agentSearchInput" placeholder="குடும்பத் தலைவர் பெயர் / Family ID / கைபேசி எண் தேடவும்">
                <button class="btn btn-secondary" id="agentSearchBtn">🔍 தேடு</button>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3 class="card-title">சமீபத்திய பதிவுகள்</h3>
                    <a href="families.html" class="btn btn-ghost btn-sm">அனைத்தையும் காண்க →</a>
                </div>
                ${
                    recentFamilies.length
                        ? `<div class="table-wrap">
                            <table>
                                <thead>
                                    <tr><th>Family ID</th><th>குடும்பத் தலைவர்</th><th>கோவில் வீடு</th><th>உறுப்பினர்கள்</th><th>தேதி</th><th></th></tr>
                                </thead>
                                <tbody>${recentRows}</tbody>
                            </table>
                        </div>`
                        : `<div class="empty-state">
                            <div class="empty-icon">📋</div>
                            <p>இன்னும் நீங்கள் எந்த குடும்பமும் பதிவு செய்யவில்லை.</p>
                            <a href="family-form.html" class="btn btn-primary">➕ முதல் குடும்பத்தை பதிவு செய்யவும்</a>
                        </div>`
                }
            </div>
        `;

        const searchInput = document.getElementById("agentSearchInput");
        const searchBtn = document.getElementById("agentSearchBtn");
        const runSearch = () => {
            const q = searchInput.value.trim();
            window.location.href = q ? `families.html?q=${encodeURIComponent(q)}` : "families.html";
        };
        searchBtn.addEventListener("click", runSearch);
        searchInput.addEventListener("keydown", (e) => {
            if (e.key === "Enter") runSearch();
        });
    }
};
