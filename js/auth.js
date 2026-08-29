/**
 * Login / Session / Role-based Access Control
 * Session தகவல்கள் sessionStorage-ல் வைக்கப்படும் (browser tab மூடும்போது
 * தானாக அழிந்துவிடும்). கடவுச்சொல் எப்போதும் plain text-ஆக இங்கு
 * சேமிக்கப்படாது / அனுப்பப்படாது.
 */

const Auth = {
    ROLES: { ADMIN: "ADMIN", AGENT: "AGENT" },
    SESSION_KEY: "skt_session",

    /** கடவுச்சொல்லை SHA-256 hash ஆக மாற்றுகிறது (plain text ஆக கையாளப்படாது) */
    async sha256(text) {
        const data = new TextEncoder().encode(text);
        const hashBuffer = await crypto.subtle.digest("SHA-256", data);
        return Array.from(new Uint8Array(hashBuffer))
            .map((b) => b.toString(16).padStart(2, "0"))
            .join("");
    },

    /** role: "ADMIN" | "AGENT", username, password → { success, user? , message? } */
    async login(role, username, password) {
        const passwordHash = await this.sha256(password);
        const result = await API.login({ role, username, passwordHash });
        if (result.success) {
            this.setSession(result.user);
        }
        return result;
    },

    setSession(user) {
        sessionStorage.setItem(this.SESSION_KEY, JSON.stringify(user));
    },

    getCurrentUser() {
        const raw = sessionStorage.getItem(this.SESSION_KEY);
        return raw ? JSON.parse(raw) : null;
    },

    logout() {
        sessionStorage.removeItem(this.SESSION_KEY);
        window.location.href = "login.html";
    },

    /**
     * Protected page-களின் ஆரம்பத்தில் அழைக்கவும்.
     * allowedRoles கொடுக்கப்படாவிட்டால் login செய்திருந்தால் போதும்.
     * திரும்பும் மதிப்பு: session இருந்தால் user object, இல்லையெனில் null
     * (இல்லையெனில் தானாக login.html-க்கு redirect செய்யும்)
     */
    requireAuth(allowedRoles) {
        const user = this.getCurrentUser();
        if (!user) {
            window.location.href = "login.html";
            return null;
        }
        if (allowedRoles && !allowedRoles.includes(user.role)) {
            window.location.href = "dashboard.html";
            return null;
        }
        return user;
    }
};
