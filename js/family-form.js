/**
 * புதிய குடும்ப பதிவு Form logic.
 * கோவில் வீடு தேர்வு (கட்டாயம்) + Section 1 (அடிப்படை விவரங்கள்) + Section 2
 * (தொடர்பு விவரங்கள்) + Section 3 (Dynamic குடும்ப உறுப்பினர் Entry) +
 * Preview Modal + Save (API.addFamily / API.updateFamily).
 */

const FamilyForm = {
    RELATIONSHIPS: [
        "குடும்பத் தலைவர்",
        "மனைவி",
        "கணவர்",
        "மகன்",
        "மகள்",
        "தந்தை",
        "தாய்",
        "தாத்தா",
        "பாட்டி",
        "சகோதரர்",
        "சகோதரி",
        "மற்றவர்கள்"
    ],
    GENDERS: ["ஆண்", "பெண்", "மற்றவை"],

    state: {
        templeHouse: "",
        basic: {
            headName: "",
            fullAddress: "",
            houseNumber: "",
            street: "",
            area: "",
            city: "",
            district: "",
            state: "தமிழ்நாடு",
            pincode: ""
        },
        contact: {
            primaryMobile: "",
            secondaryMobile: "",
            whatsapp: "",
            email: ""
        },
        members: []
    },

    validators: {
        mobile: (v) => /^[6-9]\d{9}$/.test(v),
        email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v),
        pincode: (v) => /^\d{6}$/.test(v)
    },

    genLocalId() {
        return crypto.randomUUID ? crypto.randomUUID() : "m_" + Date.now() + "_" + Math.random().toString(36).slice(2);
    },

    calculateAge(dob) {
        if (!dob) return "";
        const birth = new Date(dob);
        if (isNaN(birth.getTime())) return "";
        const today = new Date();
        let age = today.getFullYear() - birth.getFullYear();
        const m = today.getMonth() - birth.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
        return age >= 0 ? String(age) : "";
    },

    async init() {
        const user = Auth.requireAuth();
        if (!user) return;
        this.user = user;

        const params = new URLSearchParams(location.search);
        this.editId = params.get("id");
        this.isEdit = params.get("mode") === "edit" && !!this.editId;
        this.existingFamilyId = null;
        this.prefilled = false;

        const main = App.renderShell({
            rootId: "family-form-root",
            mainId: "familyFormMain",
            user,
            pageTitle: this.isEdit ? "குடும்ப பதிவை திருத்து" : "புதிய குடும்ப பதிவு"
        });
        if (!main) return;

        if (this.isEdit) {
            const result = await API.getFamilyDetails(this.editId);
            if (result.success) {
                this.existingFamilyId = this.editId;
                this.state.templeHouse = result.data.templeHouse || "";
                this.state.basic = { ...this.state.basic, ...result.data.basic };
                this.state.contact = { ...this.state.contact, ...result.data.contact };
                this.state.members = (result.data.members || []).map((m) => ({ localId: this.genLocalId(), ...m }));
                this.prefilled = true;
            }
        }

        this.render(main);
    },

    render(main) {
        const b = this.state.basic;
        const c = this.state.contact;
        const templeOptions = CONFIG.TEMPLE_HOUSES.map(
            (h) =>
                `<option value="${App.escapeHtml(h)}"${h === this.state.templeHouse ? " selected" : ""}>${App.escapeHtml(
                    h
                )}</option>`
        ).join("");

        main.innerHTML = `
            <div class="page-header"><h1>${this.isEdit ? "குடும்ப பதிவை திருத்து" : "புதிய குடும்ப பதிவு"}</h1></div>

            ${
                this.isEdit
                    ? this.prefilled
                        ? `<div class="badge badge-info" style="margin-bottom: var(--space-4);">Family ID: ${App.escapeHtml(
                              this.editId
                          )} — திருத்தும் பயன்முறை</div>`
                        : `<div class="badge badge-warning" style="margin-bottom: var(--space-4);">Family ID: ${App.escapeHtml(
                              this.editId
                          )} — இந்த பதிவு DEMO தரவில் கிடைக்கவில்லை. Backend இணைக்கப்பட்ட பிறகு (STEP 8/9) தானாக நிரப்பப்படும்</div>`
                    : ""
            }

            <div class="card" style="max-width:640px; margin-bottom: var(--space-6);">
                <div class="form-group mb-0">
                    <label for="templeHouseSelect">🛕 கோவில் வீடு<span class="required">*</span></label>
                    <select id="templeHouseSelect">
                        <option value="">கோவில் வீட்டை தேர்வு செய்யவும்</option>
                        ${templeOptions}
                    </select>
                    <span class="error-text" id="templeHouseError" hidden></span>
                </div>
            </div>

            <div class="empty-state" id="gateMsg" ${this.state.templeHouse ? "hidden" : ""}>
                <div class="empty-icon">🛕</div>
                <p>தொடர மேலே கோவில் வீட்டை தேர்வு செய்யவும்.</p>
            </div>

            <div id="formSections" ${this.state.templeHouse ? "" : "hidden"}>
                <div class="card" style="max-width:760px; margin-bottom: var(--space-6);">
                    <div class="form-section-title mt-0">1️⃣ குடும்ப அடிப்படை விவரங்கள்</div>

                    <div class="form-group">
                        <label for="f_headName">குடும்பத் தலைவர் பெயர்<span class="required">*</span></label>
                        <input type="text" id="f_headName" data-group="basic" data-field="headName" value="${App.escapeHtml(b.headName)}">
                        <span class="error-text" id="err_headName" hidden></span>
                    </div>

                    <div class="form-group">
                        <label for="f_fullAddress">முழு முகவரி</label>
                        <textarea id="f_fullAddress" data-group="basic" data-field="fullAddress">${App.escapeHtml(b.fullAddress)}</textarea>
                    </div>

                    <div class="form-row">
                        <div class="form-group">
                            <label for="f_houseNumber">வீட்டு எண்</label>
                            <input type="text" id="f_houseNumber" data-group="basic" data-field="houseNumber" value="${App.escapeHtml(b.houseNumber)}">
                        </div>
                        <div class="form-group">
                            <label for="f_street">தெரு</label>
                            <input type="text" id="f_street" data-group="basic" data-field="street" value="${App.escapeHtml(b.street)}">
                        </div>
                        <div class="form-group">
                            <label for="f_area">ஊர் / பகுதி</label>
                            <input type="text" id="f_area" data-group="basic" data-field="area" value="${App.escapeHtml(b.area)}">
                        </div>
                        <div class="form-group">
                            <label for="f_city">நகரம்</label>
                            <input type="text" id="f_city" data-group="basic" data-field="city" value="${App.escapeHtml(b.city)}">
                        </div>
                        <div class="form-group">
                            <label for="f_district">மாவட்டம்</label>
                            <input type="text" id="f_district" data-group="basic" data-field="district" value="${App.escapeHtml(b.district)}">
                        </div>
                        <div class="form-group">
                            <label for="f_state">மாநிலம்</label>
                            <input type="text" id="f_state" data-group="basic" data-field="state" value="${App.escapeHtml(b.state)}">
                        </div>
                        <div class="form-group">
                            <label for="f_pincode">அஞ்சல் குறியீடு</label>
                            <input type="text" id="f_pincode" data-group="basic" data-field="pincode" maxlength="6" inputmode="numeric" value="${App.escapeHtml(b.pincode)}">
                            <span class="error-text" id="err_pincode" hidden></span>
                        </div>
                    </div>
                </div>

                <div class="card" style="max-width:760px; margin-bottom: var(--space-6);">
                    <div class="form-section-title mt-0">2️⃣ தொடர்பு விவரங்கள்</div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="f_primaryMobile">முதன்மை கைபேசி எண்<span class="required">*</span></label>
                            <input type="tel" id="f_primaryMobile" data-group="contact" data-field="primaryMobile" maxlength="10" inputmode="numeric" value="${App.escapeHtml(c.primaryMobile)}">
                            <span class="error-text" id="err_primaryMobile" hidden></span>
                        </div>
                        <div class="form-group">
                            <label for="f_secondaryMobile">இரண்டாவது கைபேசி எண்</label>
                            <input type="tel" id="f_secondaryMobile" data-group="contact" data-field="secondaryMobile" maxlength="10" inputmode="numeric" value="${App.escapeHtml(c.secondaryMobile)}">
                            <span class="error-text" id="err_secondaryMobile" hidden></span>
                        </div>
                        <div class="form-group">
                            <label for="f_whatsapp">WhatsApp எண்</label>
                            <input type="tel" id="f_whatsapp" data-group="contact" data-field="whatsapp" maxlength="10" inputmode="numeric" value="${App.escapeHtml(c.whatsapp)}">
                            <span class="error-text" id="err_whatsapp" hidden></span>
                        </div>
                        <div class="form-group">
                            <label for="f_email">மின்னஞ்சல் முகவரி</label>
                            <input type="email" id="f_email" data-group="contact" data-field="email" value="${App.escapeHtml(c.email)}">
                            <span class="error-text" id="err_email" hidden></span>
                        </div>
                    </div>
                </div>

                <div class="card" style="max-width:760px; margin-bottom: var(--space-6);">
                    <div class="card-header">
                        <h3 class="card-title">👨‍👩‍👧‍👦 குடும்ப உறுப்பினர் விவரங்கள்<span class="required">*</span></h3>
                        <button class="btn btn-secondary btn-sm" id="addMemberBtn">➕ குடும்ப உறுப்பினரை சேர்க்கவும்</button>
                    </div>
                    <div id="membersList"></div>
                    <span class="error-text" id="membersError" hidden></span>
                </div>

                <div class="flex justify-between" style="max-width:760px;">
                    <a href="dashboard.html" class="btn btn-secondary">ரத்து செய்</a>
                    <button class="btn btn-primary" id="previewBtn">பதிவை சரிபார்க்கவும் →</button>
                </div>
            </div>
        `;

        this.renderMembersList();
        this.wireEvents(main);
    },

    wireEvents(main) {
        const templeSelect = document.getElementById("templeHouseSelect");
        const gateMsg = document.getElementById("gateMsg");
        const formSections = document.getElementById("formSections");

        templeSelect.addEventListener("change", () => {
            this.state.templeHouse = templeSelect.value;
            if (this.state.templeHouse) {
                document.getElementById("templeHouseError").hidden = true;
                templeSelect.classList.remove("input-error");
                gateMsg.hidden = true;
                formSections.hidden = false;
            } else {
                gateMsg.hidden = false;
                formSections.hidden = true;
            }
        });

        main.querySelectorAll("[data-field]").forEach((el) => {
            el.addEventListener("input", () => {
                if (el.id === "f_pincode") {
                    el.value = el.value.replace(/\D/g, "").slice(0, 6);
                } else if (el.type === "tel") {
                    el.value = el.value.replace(/\D/g, "").slice(0, 10);
                }
                this.state[el.dataset.group][el.dataset.field] = el.value;
            });
        });

        document.getElementById("previewBtn").addEventListener("click", () => this.handlePreview());
        document.getElementById("addMemberBtn").addEventListener("click", () => this.openMemberModal());

        document.getElementById("membersList").addEventListener("click", (e) => {
            const editBtn = e.target.closest(".edit-member-btn");
            const delBtn = e.target.closest(".delete-member-btn");
            if (editBtn) {
                const member = this.state.members.find((m) => m.localId === editBtn.dataset.id);
                if (member) this.openMemberModal(member);
            } else if (delBtn) {
                this.deleteMember(delBtn.dataset.id);
            }
        });
    },

    /* ============================================================
       குடும்ப உறுப்பினர் பட்டியல் (Dynamic Add / Edit / Delete)
       ============================================================ */
    renderMembersList() {
        const list = document.getElementById("membersList");
        if (!list) return;

        if (this.state.members.length === 0) {
            list.innerHTML = `
                <div class="empty-state">
                    <div class="empty-icon">👥</div>
                    <p>இன்னும் குடும்ப உறுப்பினர்கள் சேர்க்கப்படவில்லை.</p>
                </div>
            `;
            return;
        }

        list.innerHTML = this.state.members
            .map(
                (m) => `
            <div class="member-card">
                <div class="member-info">
                    <div class="member-name">${App.escapeHtml(m.name)} <span class="badge badge-neutral">${App.escapeHtml(m.relationship)}</span></div>
                    <div class="member-meta">${App.escapeHtml(m.gender)}${m.age ? " • வயது: " + App.escapeHtml(m.age) : ""}${m.mobile ? " • 📱 " + App.escapeHtml(m.mobile) : ""}</div>
                </div>
                <div class="member-actions">
                    <button class="btn btn-sm btn-ghost edit-member-btn" data-id="${m.localId}">✏️ திருத்து</button>
                    <button class="btn btn-sm btn-ghost delete-member-btn" data-id="${m.localId}">🗑️ நீக்கு</button>
                </div>
            </div>`
            )
            .join("");
    },

    deleteMember(localId) {
        if (!window.confirm("இந்த உறுப்பினரை நீக்க வேண்டுமா?")) return;
        this.state.members = this.state.members.filter((m) => m.localId !== localId);
        this.renderMembersList();
    },

    openMemberModal(existingMember) {
        const isEditMember = !!existingMember;
        const m = existingMember || { localId: null, name: "", relationship: "", gender: "", dob: "", age: "", mobile: "" };

        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        overlay.id = "memberModalOverlay";
        overlay.innerHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3 class="card-title mb-0">${isEditMember ? "உறுப்பினரை திருத்து" : "குடும்ப உறுப்பினரை சேர்க்கவும்"}</h3>
                    <button class="modal-close" id="memberModalClose">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label for="mm_name">உறுப்பினர் பெயர்<span class="required">*</span></label>
                        <input type="text" id="mm_name" value="${App.escapeHtml(m.name)}">
                        <span class="error-text" id="mmErr_name" hidden></span>
                    </div>
                    <div class="form-row">
                        <div class="form-group">
                            <label for="mm_relationship">குடும்பத் தலைவருடனான உறவு<span class="required">*</span></label>
                            <select id="mm_relationship">
                                <option value="">தேர்வு செய்யவும்</option>
                                ${this.RELATIONSHIPS.map(
                                    (r) => `<option value="${r}"${r === m.relationship ? " selected" : ""}>${r}</option>`
                                ).join("")}
                            </select>
                            <span class="error-text" id="mmErr_relationship" hidden></span>
                        </div>
                        <div class="form-group">
                            <label for="mm_gender">பாலினம்<span class="required">*</span></label>
                            <select id="mm_gender">
                                <option value="">தேர்வு செய்யவும்</option>
                                ${this.GENDERS.map((g) => `<option value="${g}"${g === m.gender ? " selected" : ""}>${g}</option>`).join("")}
                            </select>
                            <span class="error-text" id="mmErr_gender" hidden></span>
                        </div>
                        <div class="form-group">
                            <label for="mm_dob">பிறந்த தேதி</label>
                            <input type="date" id="mm_dob" value="${m.dob || ""}" max="${new Date().toISOString().slice(0, 10)}">
                        </div>
                        <div class="form-group">
                            <label for="mm_age">வயது</label>
                            <input type="text" id="mm_age" value="${App.escapeHtml(m.age || "")}" readonly>
                        </div>
                        <div class="form-group">
                            <label for="mm_mobile">கைபேசி எண்</label>
                            <input type="tel" id="mm_mobile" maxlength="10" inputmode="numeric" value="${App.escapeHtml(m.mobile || "")}">
                            <span class="error-text" id="mmErr_mobile" hidden></span>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" id="memberModalCancel">ரத்து செய்</button>
                    <button class="btn btn-primary" id="memberModalSave">சேமி</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        document.getElementById("mm_dob").addEventListener("change", (e) => {
            document.getElementById("mm_age").value = this.calculateAge(e.target.value);
        });
        document.getElementById("mm_mobile").addEventListener("input", (e) => {
            e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10);
        });

        const close = () => overlay.remove();
        document.getElementById("memberModalClose").addEventListener("click", close);
        document.getElementById("memberModalCancel").addEventListener("click", close);
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) close();
        });

        document.getElementById("memberModalSave").addEventListener("click", () => {
            const name = document.getElementById("mm_name").value.trim();
            const relationship = document.getElementById("mm_relationship").value;
            const gender = document.getElementById("mm_gender").value;
            const dob = document.getElementById("mm_dob").value;
            const age = document.getElementById("mm_age").value;
            const mobile = document.getElementById("mm_mobile").value;

            let valid = true;
            const flagErr = (field, message) => {
                const err = document.getElementById(`mmErr_${field}`);
                const input = document.getElementById(`mm_${field}`);
                if (err) {
                    err.textContent = message;
                    err.hidden = false;
                }
                if (input) input.classList.add("input-error");
                valid = false;
            };

            if (!name) flagErr("name", "உறுப்பினர் பெயர் அவசியம்");
            if (!relationship) flagErr("relationship", "உறவு தேர்வு செய்யவும்");
            if (!gender) flagErr("gender", "பாலினம் தேர்வு செய்யவும்");
            if (mobile && !this.validators.mobile(mobile)) flagErr("mobile", "சரியான 10 இலக்க கைபேசி எண் உள்ளிடவும்");

            if (!valid) return;

            if (isEditMember) {
                const idx = this.state.members.findIndex((x) => x.localId === m.localId);
                if (idx !== -1) this.state.members[idx] = { localId: m.localId, name, relationship, gender, dob, age, mobile };
            } else {
                this.state.members.push({ localId: this.genLocalId(), name, relationship, gender, dob, age, mobile });
            }

            close();
            this.renderMembersList();
            const membersError = document.getElementById("membersError");
            if (membersError) membersError.hidden = true;
        });
    },

    /* ============================================================
       Validation (Section 1 & 2)
       ============================================================ */
    showFieldError(field, message) {
        const input = document.getElementById(`f_${field}`);
        const err = document.getElementById(`err_${field}`);
        if (input) input.classList.add("input-error");
        if (err) {
            err.textContent = message;
            err.hidden = false;
        }
    },

    clearFieldError(field) {
        const input = document.getElementById(`f_${field}`);
        const err = document.getElementById(`err_${field}`);
        if (input) input.classList.remove("input-error");
        if (err) err.hidden = true;
    },

    validate() {
        let valid = true;
        let firstErrorField = null;

        ["headName", "pincode", "primaryMobile", "secondaryMobile", "whatsapp", "email"].forEach((f) =>
            this.clearFieldError(f)
        );

        const flag = (field, message) => {
            this.showFieldError(field, message);
            valid = false;
            firstErrorField = firstErrorField || field;
        };

        if (!this.state.basic.headName.trim()) {
            flag("headName", "குடும்பத் தலைவர் பெயர் அவசியம்");
        }

        if (this.state.basic.pincode && !this.validators.pincode(this.state.basic.pincode)) {
            flag("pincode", "6 இலக்க அஞ்சல் குறியீடு உள்ளிடவும்");
        }

        if (!this.state.contact.primaryMobile) {
            flag("primaryMobile", "முதன்மை கைபேசி எண் அவசியம்");
        } else if (!this.validators.mobile(this.state.contact.primaryMobile)) {
            flag("primaryMobile", "சரியான 10 இலக்க கைபேசி எண் உள்ளிடவும்");
        }

        if (this.state.contact.secondaryMobile && !this.validators.mobile(this.state.contact.secondaryMobile)) {
            flag("secondaryMobile", "சரியான 10 இலக்க கைபேசி எண் உள்ளிடவும்");
        }

        if (this.state.contact.whatsapp && !this.validators.mobile(this.state.contact.whatsapp)) {
            flag("whatsapp", "சரியான 10 இலக்க கைபேசி எண் உள்ளிடவும்");
        }

        if (this.state.contact.email && !this.validators.email(this.state.contact.email)) {
            flag("email", "சரியான மின்னஞ்சல் முகவரி உள்ளிடவும்");
        }

        if (firstErrorField) {
            const el = document.getElementById(`f_${firstErrorField}`);
            if (el) el.focus();
        }

        return valid;
    },

    handlePreview() {
        if (!this.state.templeHouse) {
            const err = document.getElementById("templeHouseError");
            err.textContent = "கோவில் வீட்டை தேர்வு செய்யவும்";
            err.hidden = false;
            document.getElementById("templeHouseSelect").classList.add("input-error");
            document.getElementById("templeHouseSelect").scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        if (!this.validate()) {
            App.showToast("தேவையான தகவல்களை சரியாக நிரப்பவும்", "danger");
            return;
        }

        const membersError = document.getElementById("membersError");
        if (this.state.members.length === 0) {
            membersError.textContent = "குறைந்தது ஒரு குடும்ப உறுப்பினரையாவது சேர்க்கவும்";
            membersError.hidden = false;
            membersError.scrollIntoView({ behavior: "smooth", block: "center" });
            App.showToast("குறைந்தது ஒரு குடும்ப உறுப்பினரையாவது சேர்க்கவும்", "danger");
            return;
        }
        membersError.hidden = true;

        this.openPreviewModal();
    },

    /* ============================================================
       Preview Modal + Save
       ============================================================ */
    openPreviewModal() {
        const b = this.state.basic;
        const c = this.state.contact;

        const addressParts = [b.houseNumber, b.street, b.area, b.city, b.district, b.state].filter((v) => v && v.trim());
        let addressLine = addressParts.join(", ");
        if (b.pincode) addressLine += (addressLine ? " - " : "") + b.pincode;
        const addressDisplay = b.fullAddress.trim() || addressLine || "-";

        const contactLines = [`முதன்மை: ${App.escapeHtml(c.primaryMobile)}`];
        if (c.secondaryMobile) contactLines.push(`இரண்டாவது: ${App.escapeHtml(c.secondaryMobile)}`);
        if (c.whatsapp) contactLines.push(`WhatsApp: ${App.escapeHtml(c.whatsapp)}`);
        if (c.email) contactLines.push(`மின்னஞ்சல்: ${App.escapeHtml(c.email)}`);

        const memberRows = this.state.members
            .map(
                (m) => `
            <tr>
                <td>${App.escapeHtml(m.name)}</td>
                <td>${App.escapeHtml(m.relationship)}</td>
                <td>${App.escapeHtml(m.gender)}</td>
                <td>${App.escapeHtml(m.dob || "-")}</td>
                <td>${App.escapeHtml(m.age || "-")}</td>
                <td>${App.escapeHtml(m.mobile || "-")}</td>
            </tr>`
            )
            .join("");

        const overlay = document.createElement("div");
        overlay.className = "modal-overlay";
        overlay.id = "previewModalOverlay";
        overlay.innerHTML = `
            <div class="modal modal-lg">
                <div class="modal-header">
                    <h3 class="card-title mb-0">பதிவு செய்யப்பட்ட விவரங்களை சரிபார்க்கவும்</h3>
                    <button class="modal-close" id="previewModalClose">&times;</button>
                </div>
                <div class="modal-body">
                    <div class="form-group">
                        <label class="mb-0">🛕 கோவில் வீடு</label>
                        <p class="mt-0">${App.escapeHtml(this.state.templeHouse)}</p>
                    </div>
                    <div class="form-group">
                        <label class="mb-0">குடும்பத் தலைவர்</label>
                        <p class="mt-0">${App.escapeHtml(b.headName)}</p>
                    </div>
                    <div class="form-group">
                        <label class="mb-0">முகவரி</label>
                        <p class="mt-0">${App.escapeHtml(addressDisplay)}</p>
                    </div>
                    <div class="form-group">
                        <label class="mb-0">தொடர்பு எண்கள்</label>
                        <p class="mt-0">${contactLines.join(" &nbsp;•&nbsp; ")}</p>
                    </div>
                    <div class="form-group mb-0">
                        <label>குடும்ப உறுப்பினர்கள் (${this.state.members.length})</label>
                        <div class="table-wrap">
                            <table>
                                <thead>
                                    <tr><th>பெயர்</th><th>உறவு</th><th>பாலினம்</th><th>பிறந்த தேதி</th><th>வயது</th><th>கைபேசி</th></tr>
                                </thead>
                                <tbody>${memberRows}</tbody>
                            </table>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button class="btn btn-secondary" id="previewEditBtn">✏️ திருத்து</button>
                    <button class="btn btn-primary" id="previewSaveBtn">✅ சேமிக்கவும்</button>
                </div>
            </div>
        `;
        document.body.appendChild(overlay);

        const close = () => overlay.remove();
        document.getElementById("previewModalClose").addEventListener("click", close);
        document.getElementById("previewEditBtn").addEventListener("click", close);
        overlay.addEventListener("click", (e) => {
            if (e.target === overlay) close();
        });

        document.getElementById("previewSaveBtn").addEventListener("click", () => this.handleSave());
    },

    async handleSave() {
        const btn = document.getElementById("previewSaveBtn");
        btn.disabled = true;
        btn.innerHTML = '<span class="spinner"></span>';

        const payload = {
            templeHouse: this.state.templeHouse,
            basic: { ...this.state.basic },
            contact: { ...this.state.contact },
            members: this.state.members.map(({ localId, ...rest }) => rest),
            agentId: this.user.agentId,
            agentName: this.user.name,
            agentRole: this.user.role
        };

        try {
            const result =
                this.isEdit && this.existingFamilyId
                    ? await API.updateFamily({ familyId: this.existingFamilyId, ...payload })
                    : await API.addFamily(payload);

            if (result.success) {
                const overlay = document.getElementById("previewModalOverlay");
                if (overlay) overlay.remove();
                const savedId = result.familyId || this.existingFamilyId;
                App.showToast(
                    this.isEdit ? `புதுப்பிக்கப்பட்டது! Family ID: ${savedId}` : `குடும்பம் வெற்றிகரமாக பதிவு செய்யப்பட்டது! Family ID: ${savedId}`,
                    "success"
                );
                setTimeout(() => {
                    window.location.href = "dashboard.html";
                }, 900);
            } else {
                App.showToast(result.message || "சேமிக்க முடியவில்லை", "danger");
                btn.disabled = false;
                btn.textContent = "✅ சேமிக்கவும்";
            }
        } catch (err) {
            App.showToast("பிழை ஏற்பட்டது. மீண்டும் முயற்சிக்கவும்", "danger");
            btn.disabled = false;
            btn.textContent = "✅ சேமிக்கவும்";
        }
    }
};
