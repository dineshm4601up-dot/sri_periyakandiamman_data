/**
 * Google Apps Script Backend-உடன் தொடர்பு கொள்ளும் API layer.
 *
 * CONFIG.API_URL நிரப்பப்படும் வரை (STEP 8/9), Login-ஐ இந்த session-க்குள்
 * சோதனை செய்ய local DEMO fallback பயன்படுத்தப்படுகிறது. இதில் கடவுச்சொற்கள்
 * SHA-256 hash ஆக மட்டுமே வைக்கப்பட்டுள்ளன (plain text இல்லை).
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
            // Real Google Apps Script Backend (STEP 8/9-ல் செயல்படுத்தப்படும்)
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
    }

    // getDashboard, getFamilies, addFamily, முதலியன பிற்பாடு STEP-களில் சேர்க்கப்படும்
};
