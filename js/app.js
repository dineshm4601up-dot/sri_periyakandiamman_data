/**
 * Application entry point / Router / Shared UI helpers (Toast).
 */

const App = {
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
    }
};
