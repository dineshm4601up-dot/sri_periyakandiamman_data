/**
 * ஸ்ரீ பெரியகாண்டியம்மன் கோவில் — Google Apps Script Backend
 *
 * இந்த ஸ்கிரிப்ட் ஒரு Google Sheet-ஐ database ஆக பயன்படுத்தி Families /
 * FamilyMembers / Agents ஆகிய 3 sheets-ஐ நிர்வகிக்கிறது.
 *
 * SETUP:
 *   1. புதிய Google Sheet ஒன்று உருவாக்கவும் (பெயர் எதுவும் ஆகலாம்).
 *   2. Extensions → Apps Script திறந்து, இந்த file-ன் முழு content-ஐயும்
 *      Code.gs-ல் paste செய்யவும்.
 *   3. மேலே உள்ள function dropdown-ல் "setupSheets" தேர்வு செய்து ▶ Run
 *      அழுத்தவும் (முதல் முறை permission கேட்கும் — Allow செய்யவும்).
 *      இது Families / FamilyMembers / Agents ஆகிய 3 sheets-ஐயும் headers-
 *      உடன் உருவாக்கி, DEMO admin/agent1 பயனர்களையும் சேர்க்கும்.
 *   4. Deploy → New deployment → Type: "Web app"
 *        Execute as: Me
 *        Who has access: Anyone
 *      Deploy செய்து கிடைக்கும் Web App URL-ஐ காப்பியெடுக்கவும்.
 *   5. அந்த URL-ஐ project-ல் config/config.js-ல் CONFIG.API_URL-ல்
 *      ஒட்டவும் (STEP 9).
 *
 * முக்கியம்: Frontend (js/api.js) POST அழைப்புகளில் Content-Type header
 * வேண்டுமென வைக்கவில்லை — இது Apps Script Web App-உடன் CORS preflight
 * தவிர்க்க தேவை. இதை மாற்றக்கூடாது.
 */

const SHEET_NAMES = {
  FAMILIES: "Families",
  MEMBERS: "FamilyMembers",
  AGENTS: "Agents"
};

const HEADERS = {
  Families: [
    "Family ID", "Temple House", "Family Head Name", "Full Address", "House Number",
    "Street", "Area", "City", "District", "State", "PIN Code",
    "Primary Mobile", "Secondary Mobile", "WhatsApp Number", "Email",
    "Created By", "Created By Role", "Created Date", "Updated Date"
  ],
  FamilyMembers: [
    "Member ID", "Family ID", "Temple House", "Member Name", "Relationship",
    "Gender", "Date of Birth", "Age", "Mobile Number", "Created Date"
  ],
  Agents: [
    "Agent ID", "Agent Name", "Mobile Number", "Username", "Password", "Role", "Status", "Created Date"
  ]
};

const TEMPLE_HOUSE_COUNT = 37;

/* ============================================================
   ENTRY POINTS (GET / POST)
   ============================================================ */
function doGet(e) {
  return handleRequest((e && e.parameter) || {});
}

function doPost(e) {
  let body = {};
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    body = (e && e.parameter) || {};
  }
  return handleRequest(body);
}

function handleRequest(params) {
  try {
    const action = params.action;
    let result;
    switch (action) {
      case "login":
        result = login(params);
        break;
      case "getDashboard":
        result = getDashboard(params);
        break;
      case "getFamilies":
        result = getFamilies(params);
        break;
      case "searchFamilies":
        result = searchFamilies(params);
        break;
      case "getFamilyDetails":
        result = getFamilyDetails(params);
        break;
      case "addFamily":
        result = addFamily(params);
        break;
      case "updateFamily":
        result = updateFamily(params);
        break;
      case "deleteFamily":
        result = deleteFamily(params);
        break;
      case "addMember":
        result = addMember(params);
        break;
      case "updateMember":
        result = updateMember(params);
        break;
      case "deleteMember":
        result = deleteMember(params);
        break;
      case "getAgents":
        result = getAgents(params);
        break;
      case "addAgent":
        result = addAgent(params);
        break;
      default:
        result = { success: false, message: "தெரியாத action: " + action };
    }
    return jsonOutput(result);
  } catch (err) {
    return jsonOutput({ success: false, message: "Server error: " + err.message });
  }
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/* ============================================================
   SHEET HELPERS
   ============================================================ */
function getOrCreateSheet(name, headers) {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    sheet.appendRow(headers);
  }
  return sheet;
}

function getSheet(name) {
  return getOrCreateSheet(name, HEADERS[name]);
}

function sheetToObjects(sheet) {
  const data = sheet.getDataRange().getValues();
  if (data.length < 2) return [];
  const headers = data[0];
  return data.slice(1).map((row) => {
    const obj = {};
    headers.forEach((h, i) => (obj[h] = row[i]));
    return obj;
  });
}

/** ஒரு sheet-ல் Family ID / Member ID / Agent ID-ஐ auto-increment ஆக generate செய்யும் (F0001, M0001, A0001...) */
function nextId(sheet, prefix) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return prefix + "0001";
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues().flat().filter(Boolean);
  let max = 0;
  ids.forEach((id) => {
    const n = parseInt(String(id).replace(prefix, ""), 10);
    if (!isNaN(n) && n > max) max = n;
  });
  return prefix + String(max + 1).padStart(4, "0");
}

/* ============================================================
   DATE HELPERS
   ============================================================ */
function isSameDay(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
function isToday(dateVal) {
  if (!dateVal) return false;
  return isSameDay(new Date(dateVal), new Date());
}
function isThisWeek(dateVal) {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  return d >= startOfWeek && d <= now;
}
function isThisMonth(dateVal) {
  if (!dateVal) return false;
  const d = new Date(dateVal);
  const now = new Date();
  return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
}
function formatDate(val) {
  if (!val) return "";
  const d = new Date(val);
  if (isNaN(d.getTime())) return String(val);
  return Utilities.formatDate(d, Session.getScriptTimeZone(), "yyyy-MM-dd");
}

/* ============================================================
   LOGIN
   ============================================================ */
function login(params) {
  const { role, username, passwordHash } = params;
  const agents = sheetToObjects(getSheet(SHEET_NAMES.AGENTS));
  const match = agents.find(
    (a) =>
      a["Username"] === username &&
      a["Role"] === role &&
      a["Password"] === passwordHash &&
      a["Status"] === "ACTIVE"
  );
  if (!match) return { success: false, message: "பயனர்பெயர் அல்லது கடவுச்சொல் தவறு" };

  return {
    success: true,
    user: {
      agentId: match["Agent ID"],
      name: match["Agent Name"],
      username: match["Username"],
      role: match["Role"],
      mobile: match["Mobile Number"]
    }
  };
}

/* ============================================================
   FAMILIES
   ============================================================ */
function addFamily(params) {
  const sheet = getSheet(SHEET_NAMES.FAMILIES);
  const familyId = nextId(sheet, "F");
  const now = new Date();
  const b = params.basic || {};
  const c = params.contact || {};

  sheet.appendRow([
    familyId, params.templeHouse, b.headName, b.fullAddress, b.houseNumber, b.street, b.area,
    b.city, b.district, b.state, b.pincode, c.primaryMobile, c.secondaryMobile, c.whatsapp, c.email,
    params.agentId, params.agentRole, now, now
  ]);

  const members = params.members || [];
  const memberSheet = getSheet(SHEET_NAMES.MEMBERS);
  members.forEach((m) => {
    const memberId = nextId(memberSheet, "M");
    memberSheet.appendRow([memberId, familyId, params.templeHouse, m.name, m.relationship, m.gender, m.dob, m.age, m.mobile, now]);
  });

  return { success: true, familyId, membersCount: members.length };
}

function updateFamily(params) {
  const sheet = getSheet(SHEET_NAMES.FAMILIES);
  const data = sheet.getDataRange().getValues();
  const rowIdx = data.findIndex((row, i) => i > 0 && row[0] === params.familyId);
  if (rowIdx === -1) return { success: false, message: "Family ID கிடைக்கவில்லை" };

  const b = params.basic || {};
  const c = params.contact || {};
  const now = new Date();
  const rowNum = rowIdx + 1;
  const createdBy = data[rowIdx][15];
  const createdByRole = data[rowIdx][16];
  const createdDate = data[rowIdx][17];

  sheet.getRange(rowNum, 1, 1, HEADERS.Families.length).setValues([[
    params.familyId, params.templeHouse, b.headName, b.fullAddress, b.houseNumber, b.street, b.area,
    b.city, b.district, b.state, b.pincode, c.primaryMobile, c.secondaryMobile, c.whatsapp, c.email,
    createdBy, createdByRole, createdDate, now
  ]]);

  // உறுப்பினர்களை மாற்றியமைத்தல்: பழையவற்றை நீக்கி புதியவற்றை சேர்க்கவும்
  const memberSheet = getSheet(SHEET_NAMES.MEMBERS);
  const memberData = memberSheet.getDataRange().getValues();
  for (let i = memberData.length - 1; i >= 1; i--) {
    if (memberData[i][1] === params.familyId) memberSheet.deleteRow(i + 1);
  }
  (params.members || []).forEach((m) => {
    const memberId = nextId(memberSheet, "M");
    memberSheet.appendRow([memberId, params.familyId, params.templeHouse, m.name, m.relationship, m.gender, m.dob, m.age, m.mobile, now]);
  });

  return { success: true, familyId: params.familyId };
}

function deleteFamily(params) {
  const sheet = getSheet(SHEET_NAMES.FAMILIES);
  const data = sheet.getDataRange().getValues();
  const rowIdx = data.findIndex((row, i) => i > 0 && row[0] === params.familyId);
  if (rowIdx === -1) return { success: false, message: "Family ID கிடைக்கவில்லை" };
  sheet.deleteRow(rowIdx + 1);

  const memberSheet = getSheet(SHEET_NAMES.MEMBERS);
  const memberData = memberSheet.getDataRange().getValues();
  for (let i = memberData.length - 1; i >= 1; i--) {
    if (memberData[i][1] === params.familyId) memberSheet.deleteRow(i + 1);
  }
  return { success: true };
}

function getFamilyDetails(params) {
  const families = sheetToObjects(getSheet(SHEET_NAMES.FAMILIES));
  const family = families.find((f) => f["Family ID"] === params.id);
  if (!family) return { success: false, message: "இந்த பதிவு கிடைக்கவில்லை" };

  const members = sheetToObjects(getSheet(SHEET_NAMES.MEMBERS))
    .filter((m) => m["Family ID"] === params.id)
    .map((m) => ({
      id: m["Member ID"],
      name: m["Member Name"],
      relationship: m["Relationship"],
      gender: m["Gender"],
      dob: formatDate(m["Date of Birth"]),
      age: m["Age"],
      mobile: m["Mobile Number"]
    }));

  return {
    success: true,
    data: {
      familyId: family["Family ID"],
      templeHouse: family["Temple House"],
      basic: {
        headName: family["Family Head Name"],
        fullAddress: family["Full Address"],
        houseNumber: family["House Number"],
        street: family["Street"],
        area: family["Area"],
        city: family["City"],
        district: family["District"],
        state: family["State"],
        pincode: family["PIN Code"]
      },
      contact: {
        primaryMobile: family["Primary Mobile"],
        secondaryMobile: family["Secondary Mobile"],
        whatsapp: family["WhatsApp Number"],
        email: family["Email"]
      },
      members
    }
  };
}

function getFamilies(params) {
  let families = sheetToObjects(getSheet(SHEET_NAMES.FAMILIES));
  if (params.role === "AGENT" && params.agentId) {
    families = families.filter((f) => f["Created By"] === params.agentId);
  }
  const members = sheetToObjects(getSheet(SHEET_NAMES.MEMBERS));
  const list = families.map((f) => ({
    familyId: f["Family ID"],
    headName: f["Family Head Name"],
    templeHouse: f["Temple House"],
    primaryMobile: f["Primary Mobile"],
    membersCount: members.filter((m) => m["Family ID"] === f["Family ID"]).length,
    date: formatDate(f["Created Date"])
  }));
  return { success: true, data: list };
}

function searchFamilies(params) {
  const q = (params.q || "").toString().trim().toLowerCase();
  let families = sheetToObjects(getSheet(SHEET_NAMES.FAMILIES));
  if (params.role === "AGENT" && params.agentId) {
    families = families.filter((f) => f["Created By"] === params.agentId);
  }
  const members = sheetToObjects(getSheet(SHEET_NAMES.MEMBERS));

  if (q) {
    families = families.filter((f) => {
      const inFamily =
        String(f["Family ID"]).toLowerCase().includes(q) ||
        String(f["Family Head Name"]).toLowerCase().includes(q) ||
        String(f["Primary Mobile"]).toLowerCase().includes(q) ||
        String(f["Temple House"]).toLowerCase().includes(q);
      const inMembers = members.some(
        (m) => m["Family ID"] === f["Family ID"] && String(m["Member Name"]).toLowerCase().includes(q)
      );
      return inFamily || inMembers;
    });
  }

  const list = families.map((f) => ({
    familyId: f["Family ID"],
    headName: f["Family Head Name"],
    templeHouse: f["Temple House"],
    primaryMobile: f["Primary Mobile"],
    membersCount: members.filter((m) => m["Family ID"] === f["Family ID"]).length,
    date: formatDate(f["Created Date"])
  }));
  return { success: true, data: list };
}

/* ============================================================
   FAMILY MEMBERS (தனித்தனியாக add/update/delete செய்ய வேண்டியிருந்தால்)
   ============================================================ */
function addMember(params) {
  const memberSheet = getSheet(SHEET_NAMES.MEMBERS);
  const memberId = nextId(memberSheet, "M");
  const now = new Date();
  memberSheet.appendRow([
    memberId, params.familyId, params.templeHouse, params.name, params.relationship,
    params.gender, params.dob, params.age, params.mobile, now
  ]);
  return { success: true, memberId };
}

function updateMember(params) {
  const memberSheet = getSheet(SHEET_NAMES.MEMBERS);
  const data = memberSheet.getDataRange().getValues();
  const rowIdx = data.findIndex((row, i) => i > 0 && row[0] === params.memberId);
  if (rowIdx === -1) return { success: false, message: "Member ID கிடைக்கவில்லை" };

  const rowNum = rowIdx + 1;
  const familyId = data[rowIdx][1];
  const templeHouse = data[rowIdx][2];
  const createdDate = data[rowIdx][9];

  memberSheet.getRange(rowNum, 1, 1, HEADERS.FamilyMembers.length).setValues([[
    params.memberId, familyId, templeHouse, params.name, params.relationship,
    params.gender, params.dob, params.age, params.mobile, createdDate
  ]]);
  return { success: true };
}

function deleteMember(params) {
  const memberSheet = getSheet(SHEET_NAMES.MEMBERS);
  const data = memberSheet.getDataRange().getValues();
  const rowIdx = data.findIndex((row, i) => i > 0 && row[0] === params.memberId);
  if (rowIdx === -1) return { success: false, message: "Member ID கிடைக்கவில்லை" };
  memberSheet.deleteRow(rowIdx + 1);
  return { success: true };
}

/* ============================================================
   AGENTS
   ============================================================ */
function getAgents(params) {
  const agents = sheetToObjects(getSheet(SHEET_NAMES.AGENTS)).map((a) => ({
    agentId: a["Agent ID"],
    name: a["Agent Name"],
    mobile: a["Mobile Number"],
    username: a["Username"],
    role: a["Role"],
    status: a["Status"],
    createdDate: formatDate(a["Created Date"])
  }));
  return { success: true, data: agents };
}

function addAgent(params) {
  const sheet = getSheet(SHEET_NAMES.AGENTS);
  const agentId = nextId(sheet, "A");
  const now = new Date();
  sheet.appendRow([
    agentId, params.name, params.mobile, params.username, params.passwordHash,
    params.role || "AGENT", "ACTIVE", now
  ]);
  return { success: true, agentId };
}

/* ============================================================
   DASHBOARD
   ============================================================ */
function getDashboard(params) {
  const families = sheetToObjects(getSheet(SHEET_NAMES.FAMILIES));
  const members = sheetToObjects(getSheet(SHEET_NAMES.MEMBERS));
  const agents = sheetToObjects(getSheet(SHEET_NAMES.AGENTS));

  if (params.agentId) {
    // ---- Agent Dashboard ----
    const mine = families.filter((f) => f["Created By"] === params.agentId);
    const mineIds = mine.map((f) => f["Family ID"]);
    const myMembers = members.filter((m) => mineIds.indexOf(m["Family ID"]) !== -1);

    const recentFamilies = mine
      .slice()
      .sort((a, b) => new Date(b["Created Date"]) - new Date(a["Created Date"]))
      .slice(0, 8)
      .map((f) => ({
        familyId: f["Family ID"],
        headName: f["Family Head Name"],
        templeHouse: f["Temple House"],
        membersCount: members.filter((m) => m["Family ID"] === f["Family ID"]).length,
        date: formatDate(f["Created Date"])
      }));

    return {
      success: true,
      data: {
        myTotalFamilies: mine.length,
        myTotalMembers: myMembers.length,
        myTodayFamilies: mine.filter((f) => isToday(f["Created Date"])).length,
        myWeekFamilies: mine.filter((f) => isThisWeek(f["Created Date"])).length,
        myMonthFamilies: mine.filter((f) => isThisMonth(f["Created Date"])).length,
        recentFamilies
      }
    };
  }

  // ---- Admin Dashboard ----
  const agentStatsMap = {};
  families.forEach((f) => {
    const agent = agents.find((a) => a["Agent ID"] === f["Created By"]);
    const name = (agent && agent["Agent Name"]) || f["Created By"] || "தெரியாதவர்";
    agentStatsMap[name] = (agentStatsMap[name] || 0) + 1;
  });
  const agentStats = Object.keys(agentStatsMap).map((name) => ({ agentName: name, count: agentStatsMap[name] }));

  return {
    success: true,
    data: {
      totalTempleHouses: TEMPLE_HOUSE_COUNT,
      totalFamilies: families.length,
      totalMembers: members.length,
      todayFamilies: families.filter((f) => isToday(f["Created Date"])).length,
      weekFamilies: families.filter((f) => isThisWeek(f["Created Date"])).length,
      monthFamilies: families.filter((f) => isThisMonth(f["Created Date"])).length,
      agentStats
    }
  };
}

/* ============================================================
   ONE-TIME SETUP — Apps Script Editor-ல் இருந்து ஒரு முறை Run செய்யவும்
   ============================================================ */
function setupSheets() {
  getOrCreateSheet(SHEET_NAMES.FAMILIES, HEADERS.Families);
  getOrCreateSheet(SHEET_NAMES.MEMBERS, HEADERS.FamilyMembers);
  const agentsSheet = getOrCreateSheet(SHEET_NAMES.AGENTS, HEADERS.Agents);

  // DEMO பயனர்கள் (frontend js/api.js-ல் உள்ள அதே demo credentials) —
  // Backend இணைந்தவுடன் அதே admin / agent1 login தொடர்ந்து வேலை செய்யும்.
  if (agentsSheet.getLastRow() < 2) {
    const now = new Date();
    agentsSheet.appendRow([
      "A0001", "நிர்வாகி", "9999999999", "admin",
      "240be518fabd2724ddb6f04eeb1da5967448d7e831c08c8fa822809f74c720a9", "ADMIN", "ACTIVE", now
    ]);
    agentsSheet.appendRow([
      "A0002", "முகவர் 1", "9876543210", "agent1",
      "f44d1ac9bf0c69b083380b86dbdf3b73797150e3cca4820ac399f7917e607647", "AGENT", "ACTIVE", now
    ]);
  }
}
