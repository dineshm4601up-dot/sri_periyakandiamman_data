/**
 * Google Apps Script Backend-உடன் தொடர்பு கொள்ளும் API layer.
 *
 * CONFIG.API_URL (config/config.js) காலியாக இருக்கும் வரை மட்டும் இந்த
 * session-க்குள் சோதனை செய்ய local DEMO fallback பயன்படுத்தப்படுகிறது.
 * அந்த URL நிரப்பப்பட்டதும் ஒவ்வொரு function-மும் தானாக real Google Apps
 * Script Backend-ஐ அழைக்கும் (கீழே ஒவ்வொரு function-லும் if (CONFIG.API_URL)
 * branch பார்க்கவும்):
 *   - Login-க்கு நிலையான demo பயனர்கள் (கடவுச்சொல் SHA-256 hash ஆக மட்டுமே)
 *   - Family/Member பதிவுகளுக்கு localStorage-ஐ ஒரு "mock Google Sheet" ஆக
 *     பயன்படுத்தி Family ID (F0001...) / Member ID (M0001...) auto-increment
 *     செய்யப்படுகிறது. இது browser-ல் மட்டும் உள்ளது — real தரவு அல்ல.
 *
 * DEMO உள்நுழைவு விவரங்கள் (backend இணைக்கும் வரை மட்டும்):
 *   நிர்வாகி → பயனர்பெயர்: admin   | கடவுச்சொல்: admin123
 *   முகவர்   → பயனர்பெயர்: agent1  | கடவுச்சொல்: agent123
 */

const API = {
    _demoUsers: [
        {
            agentId: "A0001",
            name: "நிர்வாகி",
            username: "admin",
            passwordHash: "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9",
            role: "ADMIN",
            mobile: "9999999999"
        },
        {
            agentId: "A0002",
            name: "முகவர் 1",
            username: "agent1",
            passwordHash: "f44d1ac9bf0c69b083380b86dbdf3b73797150e3cca4820ac399f7917e607647",
            role: "AGENT",
            mobile: "9876543210"
        }
    ],

    /** { role, username, passwordHash } → { success, user? , message? } */
    async login({ role, username, passwordHash }) {
        if (CONFIG.API_URL) {
            // Real Google Apps Script Backend
            const res = await fetch(CONFIG.API_URL, {
                method: "POST",
                body: JSON.stringify({ action: "login", role, username, passwordHash })
            });
            return res.json();
        }

        // ---- DEMO fallback (backend இணைக்கும் வரை மட்டும்) ----
        await new Promise((r) => setTimeout(r, 400)); // network delay simulate
        const match = this._demoUsers.find(
            (u) => u.username === username && u.role === role && u.passwordHash === passwordHash
        );
        if (!match) {
            return { success: false, message: "பயனர்பெயர் அல்லது கடவுச்சொல் தவறு" };
        }
        const { passwordHash: _omit, ...safeUser } = match;
        return { success: true, user: safeUser };
    },

    /* ============================================================
       DEMO LOCAL "SHEET" STORE (localStorage) — STEP 8/9-ல் Google
       Sheets Backend இணைக்கும் வரை Family/Member தரவுகளை பாதுகாக்க
       ============================================================ */
    _FAMILIES_KEY: "skt_demo_families",
    _MEMBERS_KEY: "skt_demo_members",

    _pad(n, len) {
        return String(n).padStart(len, "0");
    },

    _getLocalFamilies() {
        return JSON.parse(localStorage.getItem(this._FAMILIES_KEY) || "[]");
    },
    _saveLocalFamilies(list) {
        localStorage.setItem(this._FAMILIES_KEY, JSON.stringify(list));
    },
    _getLocalMembers() {
        return JSON.parse(localStorage.getItem(this._MEMBERS_KEY) || "[]");
    },
    _saveLocalMembers(list) {
        localStorage.setItem(this._MEMBERS_KEY, JSON.stringify(list));
    },

    _isSameDay(a, b) {
        return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
    },
    _isToday(iso) {
        return this._isSameDay(new Date(iso), new Date());
    },
    _isThisWeek(iso) {
        const d = new Date(iso);
        const now = new Date();
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - now.getDay());
        startOfWeek.setHours(0, 0, 0, 0);
        return d >= startOfWeek && d <= now;
    },
    _isThisMonth(iso) {
        const d = new Date(iso);
        const now = new Date();
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
    },

    /**
     * புதிய குடும்பம் + அதன் உறுப்பினர்களை சேமிக்கிறது.
     * { templeHouse, basic, contact, members, agentId, agentName, agentRole } →
     * { success, familyId?, membersCount?, message? }
     */
    async addFamily({ templeHouse, basic, contact, members, agentId, agentName, agentRole }) {
        if (CONFIG.API_URL) {
            // Real Google Apps Script Backend
            const res = await fetch(CONFIG.API_URL, {
                method: "POST",
                body: JSON.stringify({ action: "addFamily", templeHouse, basic, contact, members, agentId, agentRole })
            });
            return res.json();
        }

        // ---- DEMO fallback ----
        await new Promise((r) => setTimeout(r, 600));

        const existingFamilies = this._getLocalFamilies();
        const familyId = "F" + this._pad(existingFamilies.length + 1, 4);
        const createdDate = new Date().toISOString();

        const familyRecord = {
            familyId,
            templeHouse,
            ...basic,
            ...contact,
            createdBy: agentId,
            createdByName: agentName,
            createdByRole: agentRole,
            createdDate,
            updatedDate: createdDate
        };
        this._saveLocalFamilies([familyRecord, ...existingFamilies]);

        const existingMembers = this._getLocalMembers();
        const memberRecords = members.map((m, i) => ({
            memberId: "M" + this._pad(existingMembers.length + i + 1, 4),
            familyId,
            templeHouse,
            ...m,
            createdDate
        }));
        this._saveLocalMembers([...memberRecords, ...existingMembers]);

        return { success: true, familyId, membersCount: memberRecords.length };
    },

    /** ஏற்கனவே உள்ள குடும்பத்தை திருத்துகிறது (DEMO local store-ல் மட்டும் இருந்தால்) */
    async updateFamily({ familyId, templeHouse, basic, contact, members }) {
        if (CONFIG.API_URL) {
            const res = await fetch(CONFIG.API_URL, {
                method: "POST",
                body: JSON.stringify({ action: "updateFamily", familyId, templeHouse, basic, contact, members })
            });
            return res.json();
        }

        // ---- DEMO fallback ----
        await new Promise((r) => setTimeout(r, 600));
        const families = this._getLocalFamilies();
        const idx = families.findIndex((f) => f.familyId === familyId);
        if (idx === -1) {
            return { success: false, message: "இந்த பதிவு DEMO தரவில் கிடைக்கவில்லை" };
        }
        families[idx] = { ...families[idx], templeHouse, ...basic, ...contact, updatedDate: new Date().toISOString() };
        this._saveLocalFamilies(families);

        const remainingMembers = this._getLocalMembers().filter((m) => m.familyId !== familyId);
        const memberRecords = members.map((m, i) => ({
            memberId: "M" + this._pad(remainingMembers.length + i + 1, 4),
            familyId,
            templeHouse,
            ...m,
            createdDate: new Date().toISOString()
        }));
        this._saveLocalMembers([...memberRecords, ...remainingMembers]);

        return { success: true, familyId };
    },

    /** DEMO local store-ல் இருந்து ஒரு குடும்ப முழு விவரத்தையும் திரும்பப் பெறுகிறது (Edit-க்காக) */
    async getFamilyDetails(familyId) {
        if (CONFIG.API_URL) {
            const res = await fetch(`${CONFIG.API_URL}?action=getFamilyDetails&id=${encodeURIComponent(familyId)}`);
            return res.json();
        }

        await new Promise((r) => setTimeout(r, 300));
        const family = this._getLocalFamilies().find((f) => f.familyId === familyId);
        if (!family) {
            return { success: false, message: "இந்த பதிவு DEMO தரவில் கிடைக்கவில்லை" };
        }
        const members = this._getLocalMembers()
            .filter((m) => m.familyId === familyId)
            .map((m) => ({
                id: m.memberId,
                name: m.name,
                relationship: m.relationship,
                gender: m.gender,
                dob: m.dob,
                age: m.age,
                mobile: m.mobile
            }));

        return {
            success: true,
            data: {
                familyId,
                templeHouse: family.templeHouse,
                basic: {
                    headName: family.headName,
                    fullAddress: family.fullAddress,
                    houseNumber: family.houseNumber,
                    street: family.street,
                    area: family.area,
                    city: family.city,
                    district: family.district,
                    state: family.state,
                    pincode: family.pincode
                },
                contact: {
                    primaryMobile: family.primaryMobile,
                    secondaryMobile: family.secondaryMobile,
                    whatsapp: family.whatsapp,
                    email: family.email
                },
                members
            }
        };
    },

    /** Admin Dashboard புள்ளிவிவரங்கள் */
    async getDashboard() {
        if (CONFIG.API_URL) {
            // Real Google Apps Script Backend
            const res = await fetch(`${CONFIG.API_URL}?action=getDashboard`);
            return res.json();
        }

        // ---- DEMO fallback (base எண்கள் + localStorage-ல் இந்த session-ல் சேர்க்கப்பட்டவை) ----
        await new Promise((r) => setTimeout(r, 500));
        const localFamilies = this._getLocalFamilies();
        const localMembers = this._getLocalMembers();

        const baseAgentStats = [
            { agentName: "முகவர் 1", count: 120 },
            { agentName: "முகவர் 2", count: 85 },
            { agentName: "முகவர் 3", count: 62 }
        ];
        const agentStats = baseAgentStats.map((a) => ({
            agentName: a.agentName,
            count: a.count + localFamilies.filter((f) => f.createdByName === a.agentName).length
        }));

        return {
            success: true,
            data: {
                totalTempleHouses: CONFIG.TEMPLE_HOUSES.length,
                totalFamilies: 267 + localFamilies.length,
                totalMembers: 892 + localMembers.length,
                todayFamilies: 4 + localFamilies.filter((f) => this._isToday(f.createdDate)).length,
                weekFamilies: 23 + localFamilies.filter((f) => this._isThisWeek(f.createdDate)).length,
                monthFamilies: 87 + localFamilies.filter((f) => this._isThisMonth(f.createdDate)).length,
                agentStats
            }
        };
    },

    /** Agent Dashboard புள்ளிவிவரங்கள் (இந்த Agent பதிவு செய்தவை மட்டும்) */
    async getAgentDashboard(agentId) {
        if (CONFIG.API_URL) {
            // Real Google Apps Script Backend
            const res = await fetch(`${CONFIG.API_URL}?action=getDashboard&agentId=${encodeURIComponent(agentId)}`);
            return res.json();
        }

        // ---- DEMO fallback ----
        await new Promise((r) => setTimeout(r, 500));
        const localMembers = this._getLocalMembers();
        const myLocalFamilies = this._getLocalFamilies().filter((f) => f.createdBy === agentId);
        const myLocalMemberCount = localMembers.filter((m) =>
            myLocalFamilies.some((f) => f.familyId === m.familyId)
        ).length;

        const myLocalRecent = myLocalFamilies.map((f) => ({
            familyId: f.familyId,
            headName: f.headName,
            templeHouse: f.templeHouse,
            membersCount: localMembers.filter((m) => m.familyId === f.familyId).length,
            date: f.createdDate.slice(0, 10)
        }));

        const baseRecentFamilies = [
            { familyId: "F0042", headName: "ராமசாமி", templeHouse: "லக்காபுரம் புதூர்", membersCount: 4, date: "2026-08-28" },
            { familyId: "F0041", headName: "முருகன்", templeHouse: "சென்னிமலை", membersCount: 3, date: "2026-08-27" },
            { familyId: "F0040", headName: "செல்வம்", templeHouse: "பவானி", membersCount: 5, date: "2026-08-26" },
            { familyId: "F0039", headName: "குமார்", templeHouse: "மதுரை", membersCount: 2, date: "2026-08-25" },
            { familyId: "F0038", headName: "வேலு", templeHouse: "சேலம்", membersCount: 6, date: "2026-08-24" }
        ];

        return {
            success: true,
            data: {
                myTotalFamilies: 42 + myLocalFamilies.length,
                myTotalMembers: 156 + myLocalMemberCount,
                myTodayFamilies: 2 + myLocalFamilies.filter((f) => this._isToday(f.createdDate)).length,
                myWeekFamilies: 9 + myLocalFamilies.filter((f) => this._isThisWeek(f.createdDate)).length,
                myMonthFamilies: 21 + myLocalFamilies.filter((f) => this._isThisMonth(f.createdDate)).length,
                recentFamilies: [...myLocalRecent, ...baseRecentFamilies].slice(0, 6)
            }
        };
    }

    // getFamilies, searchFamilies, deleteFamily, getAgents, addAgent முதலியன பிற்பாடு STEP-களில் சேர்க்கப்படும்
};
