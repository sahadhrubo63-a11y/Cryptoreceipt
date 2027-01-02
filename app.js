const KEYS = {
  AUTH: "cr_auth_pass",
  PROFILE: "cr_profile",
  RECORDS: "cr_records"
};

let profile = {
  officeName: "CryptoReceipt",
  officeAddr: "Khulna, Bangladesh",
  officeContact: "+8801407193581",
  avatar: "",
  ...(JSON.parse(localStorage.getItem(KEYS.PROFILE)) || {})
};
let records = JSON.parse(localStorage.getItem(KEYS.RECORDS)) || [];
let tempAvatar = profile.avatar || "";
let showPaidStamp = false;
let showSignature = false;

const DEFAULT_PAGE_TITLE = document.title;
window.addEventListener("beforeprint", () => {
  document.title = "\u00A0";
});
window.addEventListener("afterprint", () => {
  document.title = DEFAULT_PAGE_TITLE;
});

function handleLogin() {
  const u = document.getElementById("loginUser").value.trim();
  const p = document.getElementById("loginPass").value;
  const savedPass = localStorage.getItem(KEYS.AUTH) || "admin123";
  if (u === "admin" && p === savedPass) {
    document.getElementById("loginScreen").classList.add("hidden");
    document.getElementById("mainApp").classList.remove("hidden");
    initApp();
  } else {
    alert("Invalid username or password!");
  }
}

function handleLogout() {
  document.getElementById("mainApp").classList.add("hidden");
  document.getElementById("loginScreen").classList.remove("hidden");
}

function initApp() {
  applyProfile();
  resetForm();
  renderDashboard();
  renderRecords();
}

function showTab(tab, btn) {
  document.querySelectorAll(".tab-section").forEach((el) => el.classList.add("hidden"));
  document.getElementById("tab-" + tab).classList.remove("hidden");
  document.querySelectorAll(".nav-btn").forEach((b) => b.classList.remove("active"));
  if (btn) btn.classList.add("active");
  if (tab === "dashboard") renderDashboard();
  if (tab === "records") renderRecords();
}

function applyProfile() {
  document.getElementById("navBrandName").textContent = profile.officeName;
  document.getElementById("p_brandLeft").textContent = profile.officeName;
  document.getElementById("p_officeName").textContent = profile.officeName;
  document.getElementById("p_officeAddr").textContent = profile.officeAddr;
  document.getElementById("set_officeName").value = profile.officeName;
  document.getElementById("set_officeAddr").value = profile.officeAddr;

  const contactVal = (profile.officeContact ?? "").trim();
  const contactInput = document.getElementById("set_officeContact");
  const contactPreview = document.getElementById("p_officeContact");
  if (contactInput) contactInput.value = contactVal;
  if (contactPreview) {
    if (contactVal) {
      contactPreview.textContent = /^contact\s*:/i.test(contactVal)
        ? contactVal
        : `Contact: ${contactVal}`;
      contactPreview.classList.remove("hidden");
    } else {
      contactPreview.textContent = "";
      contactPreview.classList.add("hidden");
    }
  }

  const navAv = document.getElementById("navAvatar");
  const logoBox = document.getElementById("p_logoBox");
  if (profile.avatar) {
    navAv.src = profile.avatar;
    navAv.classList.remove("hidden");
    logoBox.innerHTML = `<img src="${profile.avatar}" style="width:100%;height:100%;object-fit:cover;">`;
  } else {
    navAv.classList.add("hidden");
    logoBox.textContent = (profile.officeName || "CR").slice(0, 2).toUpperCase();
  }
}

function previewAvatarUpload(e) {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (ev) => {
    tempAvatar = ev.target.result;
  };
  reader.readAsDataURL(file);
}

function saveProfile() {
  profile.officeName = document.getElementById("set_officeName").value.trim() || "CryptoReceipt";
  profile.officeAddr = document.getElementById("set_officeAddr").value.trim();
  profile.officeContact = (document.getElementById("set_officeContact").value || "").trim();
  profile.avatar = tempAvatar;
  localStorage.setItem(KEYS.PROFILE, JSON.stringify(profile));
  const np = document.getElementById("set_newPass").value;
  if (np) {
    localStorage.setItem(KEYS.AUTH, np);
    document.getElementById("set_newPass").value = "";
  }
  applyProfile();
  alert("Profile settings saved!");
}

function genReceiptId() {
  return "CR-" + Date.now().toString().slice(-6);
}

function resetForm() {
  const now = new Date();
  document.getElementById("f_receiptId").value = genReceiptId();
  document.getElementById("f_date").value = now.toISOString().slice(0, 10);
  document.getElementById("f_time").value = now.toTimeString().slice(0, 5);
  [
    "f_txid", "f_authBy", "f_senderName", "f_senderPlatform", "f_senderIdVal",
    "f_receiverName", "f_receiverPlatform", "f_receiverIdVal",
    "f_sendCrypto", "f_sendCurrency", "f_sendNetwork",
    "f_recCrypto", "f_recCurrency", "f_recNetwork",
    "f_exCrypto", "f_exNetwork", "f_convSendCurrency", "f_payMethod", "f_payUid"
  ].forEach((id) => {
    document.getElementById(id).value = "";
  });
  document.getElementById("f_exCurrency").value = "BDT";
  document.getElementById("f_convSendCurrency").value = "BDT";
  ["f_sendAmt", "f_recAmt", "f_exAmt", "f_buyPrice", "f_convSendAmt", "f_fee"].forEach((id) => {
    document.getElementById(id).value = "0";
  });
  showPaidStamp = false;
  showSignature = false;
  syncStampSigButtons();
  calcTotal();
}

function formatStampDate(dateStr) {
  if (!dateStr) return "-";
  const parts = String(dateStr).split("-");
  if (parts.length !== 3) return String(dateStr).toUpperCase();
  const months = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
  const y = parts[0];
  const mIdx = parseInt(parts[1], 10) - 1;
  const d = parts[2];
  return `${d} ${months[mIdx] || parts[1]} ${y}`;
}

function syncStampSigButtons() {
  const paidBtn = document.getElementById("btn_togglePaid");
  const sigBtn = document.getElementById("btn_toggleSig");
  if (paidBtn) {
    paidBtn.classList.toggle("btn-stamp-active", showPaidStamp);
    paidBtn.textContent = showPaidStamp ? "Remove PAID Stamp" : "Add PAID Stamp";
  }
  if (sigBtn) {
    sigBtn.classList.toggle("btn-sig-active", showSignature);
    sigBtn.textContent = showSignature ? "Remove Signature" : "Add Signature";
  }
}

function togglePaidStamp() {
  showPaidStamp = !showPaidStamp;
  syncStampSigButtons();
  updatePreview();
}

function toggleSignature() {
  showSignature = !showSignature;
  syncStampSigButtons();
  updatePreview();
}

function toggleIdLabel(who) {
  const val = document.querySelector(`input[name="${who}IdType"]:checked`).value;
  document.getElementById(`lbl_${who}Id`).textContent =
    `7. ${who === "sender" ? "Sender" : "Receiver"} ${val}`;
  updatePreview();
}

function toggleAmountBoxes() {
  document.getElementById("box_send").classList.toggle("hidden", !document.getElementById("chk_send").checked);
  document.getElementById("box_receive").classList.toggle("hidden", !document.getElementById("chk_receive").checked);
  document.getElementById("box_exchange").classList.toggle("hidden", !document.getElementById("chk_exchange").checked);
  document.getElementById("box_convertSend").classList.toggle("hidden", !document.getElementById("chk_convertSend").checked);
  calcTotal();
}

function escHtml(v) {
  return String(v ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[ch]));
}

function calcTotal() {
  const useEx = document.getElementById("chk_exchange").checked;
  const exAmt = useEx ? (parseFloat(document.getElementById("f_exAmt").value) || 0) : 0;
  const useConvSend = document.getElementById("chk_convertSend").checked;
  const buyPrice = parseFloat(document.getElementById("f_buyPrice").value) || 0;
  const totalAmount = useConvSend ? (exAmt * buyPrice) : 0;
  const convCurr = (document.getElementById("f_convSendCurrency").value || "").trim() || "BDT";

  document.getElementById("f_convSendAmt").value = totalAmount.toFixed(2);
  document.getElementById("f_total").value = `${totalAmount.toFixed(2)} ${convCurr}`;
  updatePreview();
}

function getFormData() {
  const receiptId = document.getElementById("f_receiptId").value;
  const existing = records.find((r) => r.receiptId === receiptId);
  const useEx = document.getElementById("chk_exchange").checked;
  const exAmt = useEx ? (parseFloat(document.getElementById("f_exAmt").value) || 0) : 0;
  const useConvSend = document.getElementById("chk_convertSend").checked;
  const buyPriceNum = parseFloat(document.getElementById("f_buyPrice").value) || 0;
  const totalAmount = useConvSend ? (exAmt * buyPriceNum) : 0;
  const convCurr = (document.getElementById("f_convSendCurrency").value || "").trim() || "BDT";
  const fee = parseFloat(document.getElementById("f_fee").value) || 0;

  return {
    receiptId,
    date: document.getElementById("f_date").value,
    time: document.getElementById("f_time").value,
    type: document.getElementById("f_type").value,
    txid: document.getElementById("f_txid").value,
    authBy: document.getElementById("f_authBy").value,
    senderName: document.getElementById("f_senderName").value,
    senderPlatform: document.getElementById("f_senderPlatform").value,
    senderIdType: document.querySelector('input[name="senderIdType"]:checked').value,
    senderIdVal: document.getElementById("f_senderIdVal").value,
    receiverName: document.getElementById("f_receiverName").value,
    receiverPlatform: document.getElementById("f_receiverPlatform").value,
    receiverIdType: document.querySelector('input[name="receiverIdType"]:checked').value,
    receiverIdVal: document.getElementById("f_receiverIdVal").value,
    useSend: document.getElementById("chk_send").checked,
    sendAmt: document.getElementById("f_sendAmt").value,
    sendCrypto: document.getElementById("f_sendCrypto").value,
    sendCurrency: document.getElementById("f_sendCurrency").value,
    sendNetwork: document.getElementById("f_sendNetwork").value,
    useRec: document.getElementById("chk_receive").checked,
    recAmt: document.getElementById("f_recAmt").value,
    recCrypto: document.getElementById("f_recCrypto").value,
    recCurrency: document.getElementById("f_recCurrency").value,
    recNetwork: document.getElementById("f_recNetwork").value,
    useEx,
    exAmt: exAmt.toFixed(2),
    exCrypto: document.getElementById("f_exCrypto").value,
    exCurrency: document.getElementById("f_exCurrency").value || "BDT",
    exNetwork: document.getElementById("f_exNetwork").value,
    useConvSend,
    buyPrice: buyPriceNum.toFixed(2),
    sellPrice: existing && existing.sellPrice !== undefined ? existing.sellPrice : "",
    convSendAmt: totalAmount.toFixed(2),
    convSendCurrency: convCurr,
    totalCurrency: convCurr,
    fee: fee.toFixed(2),
    total: totalAmount,
    showPaidStamp,
    showSignature,
    payMethod: document.getElementById("f_payMethod").value,
    payUid: document.getElementById("f_payUid").value
  };
}

function updatePreview(d = getFormData()) {
  document.getElementById("p_receiptId").textContent = d.receiptId || "-";
  document.getElementById("p_type").textContent = d.type || "-";
  document.getElementById("p_date").textContent = d.date || "-";
  document.getElementById("p_time").textContent = d.time || "-";
  document.getElementById("p_sender").textContent = d.senderName || "-";
  document.getElementById("p_senderPlat").textContent = d.senderPlatform || "-";
  document.getElementById("p_senderIdLbl").textContent = d.senderIdType || "Wallet Address";
  document.getElementById("p_senderId").textContent = d.senderIdVal || "-";
  document.getElementById("p_receiver").textContent = d.receiverName || "-";
  document.getElementById("p_receiverPlat").textContent = d.receiverPlatform || "-";
  document.getElementById("p_receiverIdLbl").textContent = d.receiverIdType || "Wallet Address";
  document.getElementById("p_receiverId").textContent = d.receiverIdVal || "-";
  document.getElementById("p_payMethod").textContent = d.payMethod || "-";
  document.getElementById("p_payUid").textContent = d.payUid || "-";
  document.getElementById("p_txid").textContent = d.txid || "-";
  document.getElementById("p_fee").textContent = `${Number(d.fee || 0).toFixed(2)} BDT`;
  const totalCurr = d.totalCurrency || d.convSendCurrency || "BDT";
  document.getElementById("p_total").textContent = `${Number(d.total || 0).toFixed(2)} ${totalCurr}`;
  document.getElementById("p_authBy").textContent = d.authBy || "";

  const paidEl = document.getElementById("p_paidStamp");
  const paidDateEl = document.getElementById("p_paidDate");
  const paidByEl = document.getElementById("p_paidBy");
  if (paidEl) {
    paidEl.classList.toggle("hidden", !d.showPaidStamp);
    if (paidDateEl) paidDateEl.textContent = formatStampDate(d.date);
    if (paidByEl) paidByEl.textContent = `By: ${profile.officeName || "CryptoReceipt"}`;
  }

  const sigImg = document.getElementById("p_sigImg");
  if (sigImg) {
    if (!sigImg.getAttribute("src")) {
      sigImg.src = window.AUTHORIZED_SIGNATURE_URL || "/assets/aistudio/WhatsApp_Image_2027-01-02_at_12.11.43_AM-removebg_4dec8d3d.png";
    }
    sigImg.classList.toggle("hidden", !d.showSignature);
  }

  let html = "";
  if (d.useSend) {
    html += `
      <div class="amt-card">
        <div class="amt-card-title">Sending Amount</div>
        <div class="kv-row"><span class="kv-key">Amount</span><span class="kv-val">${d.sendAmt || "0"}</span></div>
        <div class="kv-row"><span class="kv-key">Crypto Name</span><span class="kv-val">${d.sendCrypto || "-"}</span></div>
        <div class="kv-row"><span class="kv-key">Currency Name</span><span class="kv-val">${d.sendCurrency || "-"}</span></div>
        <div class="kv-row"><span class="kv-key">Network Name</span><span class="kv-val">${d.sendNetwork || "-"}</span></div>
      </div>
    `;
  }
  if (d.useRec) {
    html += `
      <div class="amt-card">
        <div class="amt-card-title">Receive Amount</div>
        <div class="kv-row"><span class="kv-key">Amount</span><span class="kv-val">${d.recAmt || "0"}</span></div>
        <div class="kv-row"><span class="kv-key">Crypto Name</span><span class="kv-val">${d.recCrypto || "-"}</span></div>
        <div class="kv-row"><span class="kv-key">Currency Name</span><span class="kv-val">${d.recCurrency || "-"}</span></div>
        <div class="kv-row"><span class="kv-key">Network Name</span><span class="kv-val">${d.recNetwork || "-"}</span></div>
      </div>
    `;
  }
  if (d.useEx) {
    html += `
      <div class="amt-card">
        <div class="amt-card-title">Exchange Amount</div>
        <div class="kv-row"><span class="kv-key">Exchange Amount</span><span class="kv-val">${d.exAmt || "0.00"}</span></div>
        <div class="kv-row"><span class="kv-key">Crypto Name</span><span class="kv-val">${d.exCrypto || "-"}</span></div>
        <div class="kv-row"><span class="kv-key">Currency Name</span><span class="kv-val">${d.exCurrency || "BDT"}</span></div>
        <div class="kv-row"><span class="kv-key">Network Name</span><span class="kv-val">${d.exNetwork || "-"}</span></div>
      </div>
    `;
  }
  if (d.useConvSend) {
    const curr = d.totalCurrency || d.convSendCurrency || "BDT";
    html += `
      <div class="amt-card">
        <div class="amt-card-title">Total Amount</div>
        <div class="kv-row"><span class="kv-key">Buying Price</span><span class="kv-val">${escHtml(Number(d.buyPrice || 0).toFixed(2))} ${escHtml(curr)}</span></div>
        <div class="kv-row"><span class="kv-key">Total Amount</span><span class="kv-val">${escHtml(Number(d.convSendAmt || d.total || 0).toFixed(2))}</span></div>
        <div class="kv-row"><span class="kv-key">Currency</span><span class="kv-val">${escHtml(curr)}</span></div>
      </div>
    `;
  }
  document.getElementById("p_amountsArea").innerHTML = html;
}

function saveAndPreview() {
  const data = getFormData();
  const idx = records.findIndex((r) => r.receiptId === data.receiptId);
  if (idx >= 0) records[idx] = data;
  else records.unshift(data);
  localStorage.setItem(KEYS.RECORDS, JSON.stringify(records));
  updatePreview(data);
  renderDashboard();
  renderRecords();
  alert("Receipt saved to records!");
}

function renderRecords() {
  const q = (document.getElementById("searchReceipt").value || "").toLowerCase();
  const tbody = document.getElementById("recordsBody");
  const filtered = records.filter((r) => r.receiptId.toLowerCase().includes(q));
  if (!filtered.length) {
    tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;">No receipts found.</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.map((r) => `
    <tr>
      <td><b>${r.receiptId}</b></td>
      <td>${r.date}</td>
      <td><span class="badge badge-${r.type}">${r.type}</span></td>
      <td>${r.senderName || "-"}</td>
      <td>${r.receiverName || "-"}</td>
      <td><b>${Number(r.total || 0).toFixed(2)} ${escHtml(r.totalCurrency || r.convSendCurrency || "BDT")}</b></td>
      <td>
        <button class="btn btn-outline" style="padding:4px 8px;font-size:11px;" onclick="viewRecord('${r.receiptId}')">View/Print</button>
        <button class="btn btn-danger" style="padding:4px 8px;font-size:11px;" onclick="deleteRecord('${r.receiptId}')">Delete</button>
      </td>
    </tr>
  `).join("");
}

function viewRecord(id) {
  const r = records.find((x) => x.receiptId === id);
  if (!r) return;
  showPaidStamp = !!r.showPaidStamp;
  showSignature = !!r.showSignature;
  syncStampSigButtons();
  updatePreview(r);
  showTab("generate", document.querySelectorAll(".nav-btn")[1]);
  window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
}

function deleteRecord(id) {
  if (!confirm("Delete receipt " + id + "?")) return;
  records = records.filter((r) => r.receiptId !== id);
  localStorage.setItem(KEYS.RECORDS, JSON.stringify(records));
  renderRecords();
  renderDashboard();
}

function getFilteredDashboardRecords() {
  const mode = document.getElementById("dashFilter").value;
  const today = new Date().toISOString().slice(0, 10);
  const month = today.slice(0, 7);
  const year = today.slice(0, 4);

  return records.filter((r) => {
    if (mode === "daily") return r.date === today;
    if (mode === "monthly") return r.date && r.date.startsWith(month);
    if (mode === "yearly") return r.date && r.date.startsWith(year);
    return true;
  });
}

function calcReceiptPL(r) {
  const buyPrice = parseFloat(r.buyPrice) || 0;
  const qty = parseFloat(r.exAmt) || 0;
  const fee = parseFloat(r.fee) || 0;
  const savedTotal = parseFloat(r.total);
  const savedConvTotal = parseFloat(r.convSendAmt);
  const totalBuying =
    !isNaN(savedTotal) && savedTotal > 0
      ? savedTotal
      : !isNaN(savedConvTotal) && savedConvTotal > 0
        ? savedConvTotal
        : (qty > 0 ? buyPrice * qty : buyPrice);
  const hasFee = fee > 0;
  const hasSell = r.sellPrice !== undefined && r.sellPrice !== null && String(r.sellPrice).trim() !== "" && !isNaN(parseFloat(r.sellPrice));
  if (!hasSell) {
    return { hasSell: false, buyPrice, sellPrice: null, qty, fee, hasFee, totalBuying, totalSelling: null, profit: 0, pct: 0 };
  }
  const sellPrice = parseFloat(r.sellPrice);
  const totalSelling = qty > 0 ? sellPrice * qty : sellPrice;
  const profit = hasFee ? (totalSelling - totalBuying - fee) : (totalSelling - totalBuying);
  const costBasis = hasFee ? (totalBuying + fee) : totalBuying;
  const pct = costBasis > 0 ? (profit / costBasis) * 100 : 0;
  return { hasSell: true, buyPrice, sellPrice, qty, fee, hasFee, totalBuying, totalSelling, profit, pct };
}

function onSellPriceInput(receiptId, inputEl) {
  const r = records.find((x) => x.receiptId === receiptId);
  if (!r) return;
  r.sellPrice = inputEl.value.trim();
  localStorage.setItem(KEYS.RECORDS, JSON.stringify(records));

  const res = calcReceiptPL(r);
  const curr = r.totalCurrency || r.convSendCurrency || "BDT";
  const totalSellCell = document.getElementById("pl_total_sell_" + receiptId);
  const valCell = document.getElementById("pl_val_" + receiptId);
  const pctCell = document.getElementById("pl_pct_" + receiptId);

  if (totalSellCell) {
    totalSellCell.textContent = res.hasSell ? `${res.totalSelling.toFixed(2)} ${curr}` : "-";
  }
  if (valCell) {
    if (!res.hasSell) {
      valCell.textContent = "-";
      valCell.className = "";
    } else {
      valCell.textContent = `${res.profit >= 0 ? "+" : ""}${res.profit.toFixed(2)} ${curr}`;
      valCell.className = res.profit >= 0 ? "pl-pos" : "pl-neg";
    }
  }
  if (pctCell) {
    if (!res.hasSell) {
      pctCell.innerHTML = '<span class="pl-pct-badge">0.00%</span>';
    } else {
      const cls = res.pct >= 0 ? "pos" : "neg";
      pctCell.innerHTML = `<span class="pl-pct-badge ${cls}">${res.pct >= 0 ? "+" : ""}${res.pct.toFixed(2)}%</span>`;
    }
  }

  updateProfitLossMetrics(getFilteredDashboardRecords());
}

function updateProfitLossMetrics(list) {
  let totalPL = 0;
  const sorted = [...list].sort((a, b) => (a.date + (a.time || "")).localeCompare(b.date + (b.time || "")));
  const points = [{ label: "Start", val: 0 }];
  let running = 0;

  sorted.forEach((r) => {
    const res = calcReceiptPL(r);
    if (res.hasSell) {
      running += res.profit;
      totalPL += res.profit;
      points.push({ label: (r.date || "").slice(5) || r.receiptId, val: running });
    }
  });

  const kpiPL = document.getElementById("kpiPL");
  kpiPL.textContent = `${totalPL >= 0 ? "+" : ""}${totalPL.toFixed(2)} BDT`;
  kpiPL.style.color = totalPL >= 0 ? "var(--buy)" : "var(--sell)";

  // Line Graph
  const wrap = document.getElementById("lineChartWrap");
  if (points.length === 1) {
    wrap.innerHTML = '<div style="color:#6b7280;font-size:13px;text-align:center;">Enter Selling Price below to plot Profit / Loss graph.</div>';
    return;
  }

  const W = 420, H = 190, padL = 48, padR = 16, padT = 18, padB = 28;
  const vals = points.map((p) => p.val);
  let minV = Math.min(...vals, 0);
  let maxV = Math.max(...vals, 0);
  if (minV === maxV) {
    minV -= 10;
    maxV += 10;
  }

  const xOf = (i) => padL + (i / Math.max(points.length - 1, 1)) * (W - padL - padR);
  const yOf = (v) => padT + ((maxV - v) / (maxV - minV)) * (H - padT - padB);

  const zeroY = yOf(0);
  const lineColor = totalPL >= 0 ? "var(--buy)" : "var(--sell)";
  const polyPoints = points.map((p, i) => `${xOf(i).toFixed(1)},${yOf(p.val).toFixed(1)}`).join(" ");

  const circles = points.map((p, i) => `
    <circle cx="${xOf(i).toFixed(1)}" cy="${yOf(p.val).toFixed(1)}" r="4" fill="${lineColor}" stroke="#ffffff" stroke-width="1.5">
      <title>${escHtml(p.label)}: ${p.val >= 0 ? "+" : ""}${p.val.toFixed(2)} BDT</title>
    </circle>
  `).join("");

  const labels = points.map((p, i) => {
    if (points.length > 8 && i !== 0 && i !== points.length - 1 && i % Math.ceil(points.length / 5) !== 0) return "";
    return `<text x="${xOf(i).toFixed(1)}" y="${H - 8}" font-size="10" fill="#6b7280" text-anchor="middle">${escHtml(p.label)}</text>`;
  }).join("");

  wrap.innerHTML = `
    <svg viewBox="0 0 ${W} ${H}">
      <line x1="${padL}" y1="${zeroY.toFixed(1)}" x2="${W - padR}" y2="${zeroY.toFixed(1)}" stroke="#9ca3af" stroke-dasharray="4,4" stroke-width="1"/>
      <text x="${padL - 6}" y="${(zeroY + 3).toFixed(1)}" font-size="10" fill="#6b7280" text-anchor="end">0</text>
      <text x="${padL - 6}" y="${(padT + 4).toFixed(1)}" font-size="10" fill="#6b7280" text-anchor="end">${maxV.toFixed(0)}</text>
      <text x="${padL - 6}" y="${(H - padB + 3).toFixed(1)}" font-size="10" fill="#6b7280" text-anchor="end">${minV.toFixed(0)}</text>
      <polyline fill="none" stroke="${lineColor}" stroke-width="2.5" stroke-linejoin="round" points="${polyPoints}"/>
      ${circles}
      ${labels}
    </svg>
  `;
}

function renderPLTable(list) {
  const tbody = document.getElementById("plTableBody");
  const feeHeader = document.getElementById("plFeeHeader");
  if (!tbody) return;

  const hasAnyFee = list.some((r) => (parseFloat(r.fee) || 0) > 0);
  if (feeHeader) {
    feeHeader.classList.toggle("hidden", !hasAnyFee);
  }

  if (!list.length) {
    tbody.innerHTML = `<tr><td colspan="${hasAnyFee ? 11 : 10}" style="text-align:center;color:#6b7280;">No receipts found for this period.</td></tr>`;
    return;
  }

  tbody.innerHTML = list.map((r) => {
    const res = calcReceiptPL(r);
    const curr = escHtml(r.totalCurrency || r.convSendCurrency || "BDT");
    const safeId = escHtml(r.receiptId);
    const sellVal = res.hasSell ? escHtml(r.sellPrice) : "";
    const totalSellText = res.hasSell ? `${res.totalSelling.toFixed(2)} ${curr}` : "-";
    const plText = res.hasSell ? `${res.profit >= 0 ? "+" : ""}${res.profit.toFixed(2)} ${curr}` : "-";
    const plCls = res.hasSell ? (res.profit >= 0 ? "pl-pos" : "pl-neg") : "";
    const pctHtml = res.hasSell
      ? `<span class="pl-pct-badge ${res.pct >= 0 ? "pos" : "neg"}">${res.pct >= 0 ? "+" : ""}${res.pct.toFixed(2)}%</span>`
      : '<span class="pl-pct-badge">0.00%</span>';
    const feeCell = hasAnyFee
      ? `<td>${res.hasFee ? `${res.fee.toFixed(2)} BDT` : ""}</td>`
      : "";

    return `
      <tr>
        <td><b>${safeId}</b></td>
        <td>${escHtml(r.date || "-")}</td>
        <td><span class="badge badge-${escHtml(r.type)}">${escHtml(r.type)}</span></td>
        <td>${res.qty.toFixed(2)} USDT</td>
        <td>${res.buyPrice.toFixed(2)} ${curr}</td>
        <td><b>${res.totalBuying.toFixed(2)} ${curr}</b></td>
        <td><input type="number" step="any" class="pl-sell-input" value="${sellVal}" placeholder="Sell price" oninput="onSellPriceInput('${safeId}', this)"></td>
        <td><b id="pl_total_sell_${safeId}">${totalSellText}</b></td>
        ${feeCell}
        <td id="pl_val_${safeId}" class="${plCls}">${plText}</td>
        <td id="pl_pct_${safeId}">${pctHtml}</td>
      </tr>
    `;
  }).join("");
}

function renderDashboard() {
  const list = getFilteredDashboardRecords();

  let buyUsdt = 0, sellUsdt = 0, transferUsdt = 0;
  list.forEach((r) => {
    const usdt = parseFloat(r.exAmt) || 0;
    if (r.type === "Buy") buyUsdt += usdt;
    else if (r.type === "Sell") sellUsdt += usdt;
    else transferUsdt += usdt;
  });

  document.getElementById("kpiBuy").textContent = `${buyUsdt.toFixed(2)} USDT`;
  document.getElementById("kpiSell").textContent = `${sellUsdt.toFixed(2)} USDT`;
  document.getElementById("kpiTransfer").textContent = `${transferUsdt.toFixed(2)} USDT`;

  // Pie Chart
  const totalVol = buyUsdt + sellUsdt + transferUsdt;
  const pieEl = document.getElementById("pieChart");
  if (totalVol <= 0) {
    pieEl.style.background = "#e5e7eb";
    document.getElementById("pieBuyLbl").textContent = "0.00 USDT (0%)";
    document.getElementById("pieSellLbl").textContent = "0.00 USDT (0%)";
    document.getElementById("pieTransferLbl").textContent = "0.00 USDT (0%)";
  } else {
    const pBuy = (buyUsdt / totalVol) * 100;
    const pSell = (sellUsdt / totalVol) * 100;
    const pTrans = (transferUsdt / totalVol) * 100;
    const s1 = pBuy;
    const s2 = pBuy + pSell;
    pieEl.style.background = `conic-gradient(var(--buy) 0% ${s1}%, var(--sell) ${s1}% ${s2}%, var(--transfer) ${s2}% 100%)`;
    document.getElementById("pieBuyLbl").textContent = `${buyUsdt.toFixed(2)} USDT (${pBuy.toFixed(1)}%)`;
    document.getElementById("pieSellLbl").textContent = `${sellUsdt.toFixed(2)} USDT (${pSell.toFixed(1)}%)`;
    document.getElementById("pieTransferLbl").textContent = `${transferUsdt.toFixed(2)} USDT (${pTrans.toFixed(1)}%)`;
  }

  renderPLTable(list);
  updateProfitLossMetrics(list);
}
