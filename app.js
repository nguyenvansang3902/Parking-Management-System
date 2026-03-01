const licensePlateInput = document.querySelector("#license-plate");
const recognizeButton = document.querySelector("#recognize-button");
const checkSlotsButton = document.querySelector("#check-slots");
const checkinForm = document.querySelector("#checkin-form");
const ticketPreview = document.querySelector("#ticket-preview");
const slotsAvailableEl = document.querySelector("#slots-available");
const slotsUsedEl = document.querySelector("#slots-used");
const lastTicketEl = document.querySelector("#last-ticket");
const vehicleTableBody = document.querySelector("#vehicle-table tbody");
const searchPlateInput = document.querySelector("#search-plate");
const searchButton = document.querySelector("#search-button");

const state = {
  totalSlots: 120,
  vehicles: [],
};

// ✅ Nạp dữ liệu từ LocalStorage (nếu có)
function loadFromLocalStorage() {
  const data = localStorage.getItem("parkingData");
  if (data) {
    try {
      state.vehicles = JSON.parse(data);
    } catch (e) {
      console.error("Lỗi khi đọc dữ liệu LocalStorage:", e);
      state.vehicles = [];
    }
  }
}

// ✅ Lưu dữ liệu xuống LocalStorage
function saveToLocalStorage() {
  localStorage.setItem("parkingData", JSON.stringify(state.vehicles));
}

const samplePlates = ["30H-723.16", "29A-442.18", "88B-011.23", "15P1-998.77", "19A-555.68"];
let currentHighlightedRow = null;
let highlightTimer = null;

const Toast = Swal.mixin({
  toast: true,
  position: "bottom-end",
  showConfirmButton: false,
  timer: 2800,
  timerProgressBar: true,
  customClass: { popup: "toast-popup" },
  didOpen: (toast) => {
    toast.addEventListener("mouseenter", Swal.stopTimer);
    toast.addEventListener("mouseleave", Swal.resumeTimer);
  },
});

function formatTicketId() {
  const time = new Date();
  const stamp = `${String(time.getFullYear()).slice(2)}${String(time.getMonth() + 1).padStart(2, "0")}${String(time.getDate()).padStart(2, "0")}${String(time.getHours()).padStart(2, "0")}${String(time.getMinutes()).padStart(2, "0")}${String(time.getSeconds()).padStart(2, "0")}`;
  const random = Math.floor(100 + Math.random() * 900);
  return `PX-${stamp}-${random}`;
}

function normalizePlate(value) {
  return (value || "").replace(/\s+/g, "").toUpperCase();
}

function formatSlot(slotNumber) {
  if (!slotNumber) return "---";
  return `P${String(slotNumber).padStart(2, "0")}`;
}

function updateStats() {
  const used = state.vehicles.length;
  const available = state.totalSlots - used;
  slotsAvailableEl.textContent = available;
  slotsUsedEl.textContent = used;

  lastTicketEl.textContent = used ? state.vehicles[state.vehicles.length - 1].ticketId : "---";
}

function renderVehicleTable() {
  vehicleTableBody.innerHTML = "";

  if (!state.vehicles.length) {
    vehicleTableBody.innerHTML = '<tr class="empty-state"><td colspan="7">Chưa có xe nào được nhận.</td></tr>';
    return;
  }

  state.vehicles.forEach((vehicle, index) => {
    const row = document.createElement("tr");
    row.dataset.plate = vehicle.licensePlate;
    row.innerHTML = `
      <td>${vehicle.ticketId}</td>
      <td>${vehicle.licensePlate}</td>
      <td>${vehicle.vehicleType}</td>
      <td>${vehicle.owner}</td>
      <td>${formatSlot(vehicle.slotNumber)}</td>
      <td>${vehicle.createdAt}</td>
      <td><button class="secondary danger" data-index="${index}">Trả xe</button></td>
    `;
    vehicleTableBody.appendChild(row);
  });
}

function showTicketPreview(vehicle) {
  ticketPreview.innerHTML = `
    <div class="ticket-header">
      <span>Smart Parking</span>
      <div class="ticket-id">${vehicle.ticketId}</div>
    </div>
    <div class="ticket-body">
      <div class="ticket-row"><span>Biển số</span><strong>${vehicle.licensePlate}</strong></div>
      <div class="ticket-row"><span>Chủ xe</span><strong>${vehicle.owner}</strong></div>
      <div class="ticket-row"><span>Loại xe</span><strong>${vehicle.vehicleType}</strong></div>
      <div class="ticket-row"><span>Thời gian gửi</span><strong>${vehicle.createdAt}</strong></div>
    </div>
    <div class="ticket-footer"><span>Vị trí gửi</span><strong>${formatSlot(vehicle.slotNumber)}</strong></div>
  `;
  ticketPreview.style.display = "block";
}

function assignSlotNumber() {
  const taken = new Set(state.vehicles.map((vehicle) => vehicle.slotNumber));
  for (let slot = 1; slot <= state.totalSlots; slot++) {
    if (!taken.has(slot)) return slot;
  }
  return null;
}

function clearHighlightedRow() {
  if (currentHighlightedRow) currentHighlightedRow.classList.remove("highlight-row");
  if (highlightTimer) clearTimeout(highlightTimer);
}

function focusOnVehicle(vehicle) {
  clearHighlightedRow();
  const row = vehicleTableBody.querySelector(`tr[data-plate="${vehicle.licensePlate}"]`);
  if (!row) return;
  currentHighlightedRow = row;
  row.classList.add("highlight-row");
  row.scrollIntoView({ behavior: "smooth", block: "center" });
  highlightTimer = setTimeout(clearHighlightedRow, 4500);
}

function showVehicleDetails(vehicle) {
  Swal.fire({
    icon: "info",
    title: `Biển số ${vehicle.licensePlate}`,
    html: `
      <div style="text-align: left; line-height: 1.7;">
        <strong>Vé:</strong> ${vehicle.ticketId}<br />
        <strong>Chủ xe:</strong> ${vehicle.owner}<br />
        <strong>Loại xe:</strong> ${vehicle.vehicleType}<br />
        <strong>Vị trí gửi:</strong> ${formatSlot(vehicle.slotNumber)}<br />
        <strong>Thời gian gửi:</strong> ${vehicle.createdAt}
      </div>
    `,
    confirmButtonText: "Đóng",
  });
}

function handleSearch() {
  const query = normalizePlate(searchPlateInput.value);
  if (!query) {
    Toast.fire({ icon: "warning", title: "Chưa nhập biển số" });
    return;
  }

  const vehicle = state.vehicles.find((entry) => entry.licensePlate === query);
  if (!vehicle) {
    Toast.fire({ icon: "error", title: "Không tìm thấy", html: `Biển số <strong>${query}</strong> chưa được ghi nhận.` });
    return;
  }

  focusOnVehicle(vehicle);
  showVehicleDetails(vehicle);
}

// === Các sự kiện chính ===

recognizeButton.addEventListener("click", () => {
  const currentInput = licensePlateInput.value.trim();

  // ✅ Kiểm tra xem ô nhập biển số có rỗng không
  if (!currentInput) {
    Toast.fire({
      icon: "warning",
      title: "Chưa nhập biển số",
      text: "Vui lòng nhập biển số xe trước khi nhận dạng.",
    });
    return; // dừng luôn, không chạy tiếp
  }

  // Nếu đã nhập biển số thì thực hiện “nhận dạng” như bình thường
  recognizeButton.disabled = true;
  recognizeButton.textContent = "Đang phân tích...";
  licensePlateInput.classList.remove("highlight");

  setTimeout(() => {
    // Ví dụ: giả lập là hệ thống xác nhận lại biển số đã nhập
    const plate = normalizePlate(currentInput);
    licensePlateInput.value = plate;
    licensePlateInput.classList.add("highlight");

    setTimeout(() => licensePlateInput.classList.remove("highlight"), 1500);

    recognizeButton.disabled = false;
    recognizeButton.textContent = "Nhận dạng xe";

    Toast.fire({
      icon: "success",
      title: "Nhận dạng hoàn tất",
      html: `Biển số đã nhập: <strong>${plate}</strong>`,
    });
  }, 800);
});


checkSlotsButton.addEventListener("click", () => {
  const available = state.totalSlots - state.vehicles.length;
  if (available > 0)
    Toast.fire({ icon: "info", title: "Chỗ trống khả dụng", html: `Hiện còn <strong>${available}</strong> chỗ trống.` });
  else
    Toast.fire({ icon: "error", title: "Bãi xe đã đầy", text: "Vui lòng chuyển hướng xe sang bãi khác." });
});

checkinForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(checkinForm);
  const available = state.totalSlots - state.vehicles.length;

  if (available <= 0) {
    Toast.fire({ icon: "error", title: "Bãi đã đầy" });
    return;
  }

  const vehicle = {
    ticketId: formatTicketId(),
    licensePlate: normalizePlate(formData.get("licensePlate")),
    owner: (formData.get("owner") || "").trim(),
    vehicleType: formData.get("vehicleType"),
    note: formData.get("note"),
    createdAt: new Date().toLocaleString("vi-VN"),
    slotNumber: assignSlotNumber(),
  };

  if (!vehicle.licensePlate || !vehicle.owner) {
    Toast.fire({ icon: "error", title: "Thiếu thông tin" });
    return;
  }

  const duplicate = state.vehicles.some((v) => v.licensePlate === vehicle.licensePlate);
  if (duplicate) {
    Toast.fire({ icon: "warning", title: "Xe đã tồn tại" });
    return;
  }

  state.vehicles.push(vehicle);
  saveToLocalStorage(); // ✅ Lưu lại khi thêm xe
  renderVehicleTable();
  updateStats();
  showTicketPreview(vehicle);
  checkinForm.reset();
  licensePlateInput.focus();
  Toast.fire({ icon: "success", title: "Ghi vé thành công", html: `Vé: <strong>${vehicle.ticketId}</strong>` });
});

vehicleTableBody.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-index]");
  if (!button) return;
  const index = Number(button.dataset.index);
  const vehicle = state.vehicles[index];

  Swal.fire({
    title: "Xác nhận trả xe?",
    html: `Xe mang biển số <strong>${vehicle.licensePlate}</strong> sẽ được trả.`,
    icon: "question",
    showCancelButton: true,
    confirmButtonText: "Đồng ý",
    cancelButtonText: "Hủy",
  }).then((result) => {
    if (!result.isConfirmed) return;
    state.vehicles.splice(index, 1);
    saveToLocalStorage(); // ✅ Cập nhật sau khi xóa
    renderVehicleTable();
    updateStats();
    Toast.fire({ icon: "info", title: "Xe đã rời bãi" });
  });
});

searchButton.addEventListener("click", handleSearch);
searchPlateInput.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    event.preventDefault();
    handleSearch();
  }
});

const resetButton = checkinForm.querySelector('button[type="reset"]');
resetButton.addEventListener("click", () => {
  // Ẩn phần vé xem trước
  ticketPreview.innerHTML = "";
  ticketPreview.style.display = "none";

  // Bỏ highlight (nếu đang có)
  licensePlateInput.classList.remove("highlight");

  // Thông báo nhỏ
  Toast.fire({
    icon: "info",
    title: "Đã làm mới",
    text: "Bảng thông tin đã được làm mới.",
  });
});

// === Khởi động ===
loadFromLocalStorage(); // ✅ Nạp dữ liệu trước
updateStats();
renderVehicleTable();
