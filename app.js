var memStore = {};
function safeGet(k, def) {
  try { var v = window.localStorage.getItem(k); return v !== null ? v : def; }
  catch (e) { return memStore[k] !== undefined ? memStore[k] : def; }
}
function safeSet(k, v) {
  memStore[k] = v;
  try { window.localStorage.setItem(k, v); } catch (e) {}
}

var current = "";
var exprEl = document.getElementById("expr");
var liveEl = document.getElementById("live");
var themes = ["", "theme-neon", "theme-light"];
var themeIdx = parseInt(safeGet("sc_theme", "0"), 10) || 0;
if (themes[themeIdx]) document.body.classList.add(themes[themeIdx]);

function safeEval(str) {
  if (!str) return null;
  var s = str.replace(/×/g, "*").replace(/÷/g, "/").replace(/−/g, "-").replace(/\s+/g, "");
  s = s.replace(/(\d+(?:\.\d+)?)%/g, function(_, n) { return String(parseFloat(n) / 100); });
  if (!/^[0-9+\-*/.]+$/.test(s)) return null;
  var tokens = s.match(/(\d+(?:\.\d+)?|[+\-*/])/g);
  if (!tokens || !tokens.length) return null;
  if (tokens[0] === "-" && tokens.length > 1) tokens.splice(0, 2, "-" + tokens[1]);

  var nums = [], ops = [];
  for (var i = 0; i < tokens.length; i++) {
    if (i % 2 === 0) {
      var n = parseFloat(tokens[i]);
      if (isNaN(n)) return null;
      nums.push(n);
    } else {
      if ("+-*/".indexOf(tokens[i]) === -1) return null;
      ops.push(tokens[i]);
    }
  }
  if (nums.length !== ops.length + 1) return null;

  for (var j = 0; j < ops.length; ) {
    if (ops[j] === "*" || ops[j] === "/") {
      if (ops[j] === "/" && nums[j + 1] === 0) return null;
      var val = ops[j] === "*" ? nums[j] * nums[j + 1] : nums[j] / nums[j + 1];
      nums.splice(j, 2, val);
      ops.splice(j, 1);
    } else { j++; }
  }
  var ans = nums[0];
  for (var k = 0; k < ops.length; k++) {
    ans = ops[k] === "+" ? ans + nums[k + 1] : ans - nums[k + 1];
  }
  if (!isFinite(ans)) return null;
  return Math.round(ans * 100000000) / 100000000;
}

function updateDisplay() {
  exprEl.textContent = current || "0";
  exprEl.scrollLeft = exprEl.scrollWidth;
  var res = safeEval(current);
  liveEl.textContent = (res !== null && current !== "" && String(res) !== current) ? "= " + res : "";
}

function addVal(v) { current += v; updateDisplay(); }
function clearAll() { current = ""; updateDisplay(); }
function delOne() { current = current.slice(0, -1); updateDisplay(); }

function calculate() {
  if (current === "1234") { current = ""; updateDisplay(); openVault(); return; }
  var res = safeEval(current);
  if (res !== null) {
    saveHistory(current, res);
    current = String(res);
    updateDisplay();
    speakHindi("उत्तर है " + res);
  } else if (current) {
    showToast("सही संख्या लिखें");
  }
}

function switchView(id, title, el) {
  var views = document.querySelectorAll(".view");
  for (var i = 0; i < views.length; i++) views[i].classList.remove("active");
  document.getElementById("view-" + id).classList.add("active");
  document.getElementById("pageTitle").textContent = title;
  var items = document.querySelectorAll(".menu-item");
  for (var j = 0; j < items.length; j++) items[j].classList.remove("active");
  if (el) el.classList.add("active");
  toggleDrawer();
}

function toggleDrawer() {
  document.getElementById("drawer").classList.toggle("open");
  document.getElementById("overlay").classList.toggle("show");
}

function cycleTheme() {
  document.body.classList.remove("theme-neon", "theme-light", "theme-emerald", "theme-ruby");
  themeIdx = (themeIdx + 1) % themes.length;
  if (themes[themeIdx]) document.body.classList.add(themes[themeIdx]);
  safeSet("sc_theme", String(themeIdx));
  showToast(["VIP Gold थीम", "Neon थीम", "Light थीम"][themeIdx]);
}

// 1. Byaaj
function calcByaaj() {
  var p = parseFloat(document.getElementById("b_amt").value) || 0;
  var r = parseFloat(document.getElementById("b_rate").value) || 0;
  var y = parseFloat(document.getElementById("b_yr").value) || 0;
  var m = parseFloat(document.getElementById("b_mo").value) || 0;
  var d = parseFloat(document.getElementById("b_dy").value) || 0;
  var mos = (y * 12) + m + (d / 30);
  var intr = p * (r / 100) * mos;
  var box = document.getElementById("b_res");
  box.style.display = "block";
  box.innerHTML = "कुल समय: <b>" + mos.toFixed(2) + " महीने</b><br>कुल ब्याज: <b>₹" + intr.toFixed(2) + "</b><br>कुल देय रकम: <span class='res-big'>₹" + (p + intr).toFixed(2) + "</span>";
}

// 2. Cash Note Counter
var denoms = [500, 200, 100, 50, 20, 10, 5, 2, 1];
(function() {
  var html = "";
  for (var i = 0; i < denoms.length; i++) {
    var d = denoms[i];
    html += '<div class="note-row"><span class="note-label">₹' + d + ' ×</span><input type="number" class="input" id="nt_' + d + '" placeholder="0" oninput="updateNotes()" /><span class="note-sum" id="ns_' + d + '">₹0</span></div>';
  }
  document.getElementById("noteRows").innerHTML = html;
})();

function updateNotes() {
  var total = 0, count = 0;
  for (var i = 0; i < denoms.length; i++) {
    var d = denoms[i], c = parseInt(document.getElementById("nt_" + d).value, 10) || 0;
    document.getElementById("ns_" + d).textContent = "₹" + (c * d);
    total += c * d; count += c;
  }
  document.getElementById("n_count").textContent = count;
  document.getElementById("n_total").textContent = "₹" + total;
}
function resetNotes() {
  for (var i = 0; i < denoms.length; i++) document.getElementById("nt_" + denoms[i]).value = "";
  updateNotes();
}
function copyNotes() {
  var lines = ["💵 कैश हिसाब (SuperCalc VIP):"];
  for (var i = 0; i < denoms.length; i++) {
    var d = denoms[i], c = parseInt(document.getElementById("nt_" + d).value, 10) || 0;
    if (c > 0) lines.push("₹" + d + " × " + c + " = ₹" + (d * c));
  }
  lines.push("कुल नोट: " + document.getElementById("n_count").textContent);
  lines.push("कुल रकम: " + document.getElementById("n_total").textContent);
  copyText(lines.join("\n"));
}

// 3. Land
function calcLand() {
  var val = parseFloat(document.getElementById("l_val").value) || 0;
  var unit = document.getElementById("l_unit").value;
  var price = parseFloat(document.getElementById("l_price").value) || 0;
  var sqft = unit === "sqft" ? val : unit === "dismil" ? val * 435.6 : unit === "kattha" ? val * 1361.25 : unit === "bigha" ? val * 27225 : val * 68.0625;
  var kattha = sqft / 1361.25;
  var html = "बीघा: <b>" + (kattha / 20).toFixed(3) + "</b><br>कट्ठा: <b>" + kattha.toFixed(3) + "</b><br>धुर: <b>" + (kattha * 20).toFixed(2) + "</b><br>डिसमिल: <b>" + (sqft / 435.6).toFixed(3) + "</b><br>स्क्वायर फ़ीट: <b>" + sqft.toFixed(1) + " sq.ft</b>";
  if (price > 0) html += "<br>अनुमानित कीमत: <span class='res-big'>₹" + Math.round(kattha * price) + "</span>";
  var box = document.getElementById("l_res"); box.style.display = "block"; box.innerHTML = html;
}

// 4. GST & Discount
function calcGST(isAdd) {
  var amt = parseFloat(document.getElementById("g_amt").value) || 0;
  var rate = parseFloat(document.getElementById("g_rate").value) || 0;
  var gst = isAdd ? (amt * rate / 100) : (amt - (amt * 100 / (100 + rate)));
  var finalAmt = isAdd ? (amt + gst) : (amt - gst);
  var box = document.getElementById("g_res"); box.style.display = "block";
  box.innerHTML = "GST (" + rate + "%): <b>₹" + gst.toFixed(2) + "</b><br>" + (isAdd ? "GST सहित कुल: " : "बिना GST रकम: ") + "<span class='res-big'>₹" + finalAmt.toFixed(2) + "</span>";
}
function calcDisc() {
  var amt = parseFloat(document.getElementById("d_amt").value) || 0;
  var off = parseFloat(document.getElementById("d_off").value) || 0;
  var save = amt * off / 100;
  var box = document.getElementById("d_res"); box.style.display = "block";
  box.innerHTML = "बचत: <b>₹" + save.toFixed(2) + "</b><br>देना होगा: <span class='res-big'>₹" + (amt - save).toFixed(2) + "</span>";
}

// 5. Gold
function calcGold() {
  var wt = parseFloat(document.getElementById("gd_wt").value) || 0;
  var rate = parseFloat(document.getElementById("gd_rate").value) || 0;
  var mc = parseFloat(document.getElementById("gd_mc").value) || 0;
  var base = (wt / 10) * rate, making = base * (mc / 100), sub = base + making, gst = sub * 0.03;
  var box = document.getElementById("gd_res"); box.style.display = "block";
  box.innerHTML = "सोने की कीमत: <b>₹" + base.toFixed(0) + "</b><br>मेकिंग चार्ज: <b>₹" + making.toFixed(0) + "</b><br>GST (3%): <b>₹" + gst.toFixed(0) + "</b><br>कुल बिल: <span class='res-big'>₹" + (sub + gst).toFixed(0) + "</span>";
}

// 6. SIP & Petrol
function calcSIP() {
  var p = parseFloat(document.getElementById("s_amt").value) || 0;
  var r = parseFloat(document.getElementById("s_rate").value) || 0;
  var y = parseFloat(document.getElementById("s_yr").value) || 0;
  var i = (r / 12) / 100, n = y * 12, inv = p * n;
  var fv = i > 0 ? p * ((Math.pow(1 + i, n) - 1) / i) * (1 + i) : inv;
  var box = document.getElementById("s_res"); box.style.display = "block";
  box.innerHTML = "कुल निवेश: <b>₹" + Math.round(inv) + "</b><br>मुनाफ़ा: <b>₹" + Math.round(fv - inv) + "</b><br>कुल फंड: <span class='res-big'>₹" + Math.round(fv) + "</span>";
}
function calcPetrol() {
  var km = parseFloat(document.getElementById("p_km").value) || 0;
  var mil = parseFloat(document.getElementById("p_mil").value) || 1;
  var rate = parseFloat(document.getElementById("p_rate").value) || 0;
  var ppl = parseInt(document.getElementById("p_ppl").value, 10) || 1;
  var fuel = km / mil, cost = fuel * rate;
  var box = document.getElementById("p_res"); box.style.display = "block";
  box.innerHTML = "पेट्रोल: <b>" + fuel.toFixed(2) + " लीटर</b><br>कुल खर्च: <span class='res-big'>₹" + Math.round(cost) + "</span><br>प्रति व्यक्ति: <b>₹" + Math.round(cost / ppl) + "</b>";
}

// 7. Student, Age & BMI
function calcPerc() {
  var o = parseFloat(document.getElementById("st_obt").value) || 0;
  var t = parseFloat(document.getElementById("st_tot").value) || 1;
  var box = document.getElementById("st_res"); box.style.display = "block";
  box.innerHTML = "रिज़ल्ट: <span class='res-big'>" + ((o / t) * 100).toFixed(2) + "%</span>";
}
function calcAge() {
  var dobVal = document.getElementById("ag_dob").value;
  if (!dobVal) { showToast("पहले जन्मतिथि चुनें"); return; }
  var dob = new Date(dobVal), now = new Date();
  var yrs = now.getFullYear() - dob.getFullYear(), mos = now.getMonth() - dob.getMonth(), days = now.getDate() - dob.getDate();
  if (days < 0) { mos--; days += 30; }
  if (mos < 0) { yrs--; mos += 12; }
  var box = document.getElementById("ag_res"); box.style.display = "block";
  box.innerHTML = "उम्र: <span class='res-big'>" + yrs + " साल, " + mos + " महीने, " + days + " दिन</span>";
}
function calcBMI() {
  var w = parseFloat(document.getElementById("bm_w").value) || 0;
  var h = (parseFloat(document.getElementById("bm_h").value) || 1) / 100;
  var bmi = w / (h * h);
  var st = bmi < 18.5 ? "कम वज़न" : bmi < 25 ? "स्वस्थ ✅" : bmi < 30 ? "ज़्यादा वज़न" : "मोटापा";
  var box = document.getElementById("bm_res"); box.style.display = "block";
  box.innerHTML = "BMI: <span class='res-big'>" + bmi.toFixed(1) + "</span> (" + st + ")";
}

// History & Vault
function closeModal(id) { document.getElementById(id).classList.remove("show"); }
function saveHistory(exp, res) {
  var list = JSON.parse(safeGet("sc_hist", "[]"));
  list.unshift({ exp: exp, res: res });
  if (list.length > 20) list.pop();
  safeSet("sc_hist", JSON.stringify(list));
}
function openHistory() {
  var list = JSON.parse(safeGet("sc_hist", "[]"));
  var box = document.getElementById("histList");
  box.innerHTML = list.length ? list.map(function(it) {
    return '<div class="hist-item" onclick="loadHist(\'' + it.res + '\')"><div class="hist-exp">' + it.exp + '</div><div class="hist-res">= ' + it.res + '</div></div>';
  }).join("") : "<p style='text-align:center;color:var(--text-muted);padding:16px;'>कोई हिसाब सेव नहीं है।</p>";
  document.getElementById("histModal").classList.add("show");
}
function loadHist(val) { current = String(val); updateDisplay(); closeModal("histModal"); }
function clearHistory() { safeSet("sc_hist", "[]"); openHistory(); }

function openVault() {
  renderNotes();
  document.getElementById("vaultModal").classList.add("show");
  showToast("सीक्रेट लॉकर खुल गया 🔓");
}
function renderNotes() {
  var notes = JSON.parse(safeGet("sc_notes", "[]"));
  var box = document.getElementById("noteList");
  box.innerHTML = notes.length ? notes.map(function(n, i) {
    return '<div class="note-card"><span>' + n + '</span><button class="icon-btn" style="width:30px;height:30px;color:var(--danger);" onclick="delNote(' + i + ')">🗑</button></div>';
  }).join("") : "<p style='text-align:center;color:var(--text-muted);padding:12px;'>कोई सीक्रेट नोट नहीं है।</p>";
}
function saveNote() {
  var inp = document.getElementById("noteInput");
  if (!inp.value.trim()) return;
  var notes = JSON.parse(safeGet("sc_notes", "[]"));
  notes.unshift(inp.value.trim());
  safeSet("sc_notes", JSON.stringify(notes));
  inp.value = ""; renderNotes();
}
function delNote(i) {
  var notes = JSON.parse(safeGet("sc_notes", "[]"));
  notes.splice(i, 1); safeSet("sc_notes", JSON.stringify(notes)); renderNotes();
}

// Voice & Copy
function startVoice() {
  var SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) { showToast("वॉइस के लिए Chrome या APK में खोलें 🎤"); return; }
  var btn = document.getElementById("voiceBtn");
  var rec = new SpeechRec(); rec.lang = "hi-IN";
  btn.textContent = "🔴 सुन रहा हूँ...";
  rec.onresult = function(e) {
    var text = e.results[0][0].transcript.toLowerCase()
      .replace(/plus|प्लस|जोड़|जमा/g, "+").replace(/minus|माइनस|घटा/g, "-")
      .replace(/into|multiply|guna|गुणा|x/g, "×").replace(/divide|by|bhag|भाग/g, "÷")
      .replace(/[^0-9+\-×÷.%]/g, "");
    if (text) { current = text; updateDisplay(); calculate(); }
    else showToast("समझ नहीं आया, फिर बोलें");
  };
  rec.onerror = function() { showToast("माइक की अनुमति दें"); };
  rec.onend = function() { btn.textContent = "🎤 बोलकर हिसाब करें"; };
  rec.start();
}
function speakHindi(msg) {
  try {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      var u = new SpeechSynthesisUtterance(msg); u.lang = "hi-IN";
      window.speechSynthesis.speak(u);
    }
  } catch (e) {}
}
function copyResult() {
  var txt = liveEl.textContent ? liveEl.textContent.replace("= ", "") : exprEl.textContent;
  copyText(txt);
}
function copyText(txt) {
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt);
  showToast("कॉपी हो गया ✅");
}
function showToast(msg) {
  var t = document.getElementById("toast");
  t.textContent = msg; t.style.display = "block";
  clearTimeout(window._t);
  window._t = setTimeout(function() { t.style.display = "none"; }, 2200);
}

// 8. Refer & VIP Level System
var refCount = parseInt(safeGet("sc_refs", "0"), 10) || 0;
var userName = safeGet("sc_uname", "VIP User");
var myCode = safeGet("sc_mycode", "");
if (!myCode) {
  myCode = "VIP" + Math.floor(1000 + Math.random() * 9000);
  safeSet("sc_mycode", myCode);
}
var bonusUsed = safeGet("sc_bonus", "0") === "1";
var vipThemeToggle = 0;

var levels = [
  { lv: 1, name: "Bronze VIP", need: 0, icon: "🥉", reward: "सभी स्मार्ट कैलकुलेटर टूल्स" },
  { lv: 2, name: "Silver VIP", need: 2, icon: "🥈", reward: "VIP कार्ड पर अपना नाम लिखें" },
  { lv: 3, name: "Gold VIP", need: 5, icon: "🥇", reward: "2 नई सीक्रेट VIP थीम अनलॉक" },
  { lv: 4, name: "Diamond VIP", need: 10, icon: "💎", reward: "टॉप VIP लीडरबोर्ड बैज" },
  { lv: 5, name: "Super VIP", need: 20, icon: "👑", reward: "लाइफ़टाइम Ad-Free VIP स्टेटस" }
];

function renderVIP() {
  var cur = levels[0], next = levels[1];
  for (var i = 0; i < levels.length; i++) {
    if (refCount >= levels[i].need) { cur = levels[i]; next = levels[i + 1] || null; }
  }
  document.querySelector(".vip-card-title").textContent = cur.icon + " " + userName + " • " + cur.name;
  document.querySelector(".vip-card-sub").textContent = "कुल रेफर: " + refCount + (next ? " | अगला: " + (next.need - refCount) + " बाकी" : " | मैक्स लेवल 👑");
  document.getElementById("rf_code").textContent = myCode;
  document.getElementById("rf_title").textContent = cur.icon + " Level " + cur.lv + " • " + cur.name;
  document.getElementById("rf_sub").textContent = next ? ("कुल रेफर: " + refCount + " / " + next.need + " (अगला: " + next.name + ")") : "बधाई हो! आप Super VIP पर हैं 👑";
  var pct = next ? Math.min(100, Math.round((refCount / next.need) * 100)) : 100;
  document.getElementById("rf_prog").style.width = pct + "%";

  var rHtml = "";
  for (var k = 0; k < levels.length; k++) {
    var l = levels[k];
    rHtml += '<div class="reward-row"><span>' + l.icon + ' <b>Lv.' + l.lv + '</b> (' + l.need + ' रेफर) - ' + l.reward + '</span><span>' + (refCount >= l.need ? "✅" : "🔒") + '</span></div>';
  }
  document.getElementById("rf_rewards").innerHTML = rHtml;

  var board = [
    { name: "रोहित शर्मा", refs: 28 }, { name: "अंकित कुमार", refs: 19 },
    { name: "प्रिया सिंह", refs: 12 }, { name: "विकास यादव", refs: 7 },
    { name: userName + " (आप)", refs: refCount, isMe: true }
  ];
  board.sort(function(a, b) { return b.refs - a.refs; });
  var lbHtml = "";
  for (var j = 0; j < board.length; j++) {
    lbHtml += '<div class="lb-row' + (board[j].isMe ? ' me' : '') + '"><span>#' + (j + 1) + ' ' + board[j].name + '</span><span>' + board[j].refs + ' रेफर</span></div>';
  }
  document.getElementById("rf_lb").innerHTML = lbHtml;
}

function shareAppVIP() {
  var msg = "🔥 मैंने एक कमाल का All-in-One *SuperCalc VIP* ऐप इस्तेमाल किया! मेरा VIP कोड *" + myCode + "* डालकर बोनस पाएं!";
  refCount += 1; safeSet("sc_refs", String(refCount)); renderVIP();
  showToast("शेयर सफल! +1 रेफर जुड़ गया 🎉");
  try { window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank"); } catch (e) {}
}
function copyMyCode() { copyText(myCode); }
function saveVIPName() {
  if (refCount < 2) { showToast("इसके लिए Level 2 (2 रेफर) चाहिए 🔒"); return; }
  var val = document.getElementById("vipNameInp").value.trim();
  if (!val) return;
  userName = val; safeSet("sc_uname", userName); renderVIP(); showToast("VIP नाम सेव हो गया ✅");
}
function claimFriendCode() {
  if (bonusUsed) { showToast("आप बोनस पहले ही ले चुके हैं"); return; }
  var val = document.getElementById("friendCodeInp").value.trim().toUpperCase();
  if (val.length < 4 || val === myCode) { showToast("सही दोस्त का कोड डालें"); return; }
  bonusUsed = true; safeSet("sc_bonus", "1"); refCount += 1; safeSet("sc_refs", String(refCount));
  renderVIP(); showToast("बोनस मिल गया! +1 रेफर 🎁");
}
function unlockSecretTheme() {
  if (refCount < 5) { showToast("सीक्रेट थीम के लिए Level 3 (5 रेफर) चाहिए 🔒"); return; }
  document.body.classList.remove("theme-neon", "theme-light", "theme-emerald", "theme-ruby");
  vipThemeToggle = (vipThemeToggle + 1) % 2;
  if (vipThemeToggle === 1) { document.body.classList.add("theme-emerald"); showToast("Royal Emerald VIP थीम चालू 💎"); }
  else { document.body.classList.add("theme-ruby"); showToast("Ruby Red VIP थीम चालू 🔥"); }
}

renderVIP();
// --- BMI और रेफरल फिक्स ---
function calcBMI() {
  var w = parseFloat(document.getElementById("bm_w").value);
  var hCm = parseFloat(document.getElementById("bm_h").value);
  if (!w || !hCm || w <= 0 || hCm <= 0) {
    showToast("पहले अपना वज़न (kg) और लंबाई (cm) टाइप करें");
    return;
  }
  var h = hCm / 100;
  var bmi = w / (h * h);
  var st = bmi < 18.5 ? "कम वज़न" : bmi < 25 ? "बिल्कुल स्वस्थ ✅" : bmi < 30 ? "थोड़ा ज़्यादा वज़न" : "मोटापा";
  var box = document.getElementById("bm_res");
  box.style.display = "block";
  box.innerHTML = "वज़न: <b>" + w + " kg</b> | लंबाई: <b>" + hCm + " cm</b><br>BMI स्कोर: <span class='res-big'>" + bmi.toFixed(1) + "</span> (" + st + ")";
}

var lastShareTime = 0;
function shareAppVIP() {
  var now = Date.now();
  if (now - lastShareTime < 15000) {
    var wait = Math.ceil((15000 - (now - lastShareTime)) / 1000);
    showToast("अगला शेयर " + wait + " सेकंड बाद करें ⏳");
    return;
  }
  lastShareTime = now;
  var msg = "🔥 मैंने एक कमाल का All-in-One *SuperCalc VIP* ऐप इस्तेमाल किया! मेरा VIP कोड *" + myCode + "* डालकर बोनस पाएं!";
  try { window.open("https://wa.me/?text=" + encodeURIComponent(msg), "_blank"); } catch (e) {}
  showToast("WhatsApp पर शेयर पूरा करें...");
  setTimeout(function() {
    refCount += 1;
    safeSet("sc_refs", String(refCount));
    renderVIP();
    showToast("शेयर सफल! +1 रेफर जुड़ गया 🎉");
  }, 5000);
}
