const categoryFilters = document.querySelector("#category-filters");
const galleryColumns = [...document.querySelectorAll(".gallery-column")];
const searchForm = document.querySelector(".search-form");
const searchInput = document.querySelector("#cake-search");
const contactForm = document.querySelector("#contact-form");
const countLabel = document.querySelector("#result-count");
const emptyState = document.querySelector("#empty-state");
const errorState = document.querySelector("#error-state");
const gallery = document.querySelector("#gallery");
const cakeDialog = document.querySelector("#cake-dialog");
const manageButton = document.querySelector("#manage-button");
const addButton = document.querySelector("#add-button");
const adminDialog = document.querySelector("#admin-dialog");
const adminForm = document.querySelector("#admin-form");
const editorDialog = document.querySelector("#editor-dialog");
const editorForm = document.querySelector("#editor-form");
const editorError = document.querySelector("#editor-error");
const managementMessage = document.querySelector("#management-message");
const adminPasswordInput = document.querySelector("#admin-password");
const categoryOptions = document.querySelector("#category-options");
const imageInput = document.querySelector("#cake-image");
const imageUrlInput = document.querySelector("#cake-image-url");
const imagePreview = document.querySelector("#image-preview");
let activeCategory = "all";
let requestNumber = 0;
let cakeDialogScrollY = null;
const dialogScrollPositions = new WeakMap();
let manageMode = false;
let editingCakeId = null;
let searchTimer;
let previewObjectUrl = null;

function setManagementMessage(message) {
  managementMessage.textContent = message;
  managementMessage.hidden = !message;
}

function updateManagementControls() {
  manageButton.textContent = manageMode ? "Thoát quản lý" : "Quản lý bộ sưu tập";
  addButton.hidden = !manageMode;
}

function selectCategory(category) {
  activeCategory = category;
  document.querySelectorAll(".filter-button").forEach((filter) => {
    const isActive = filter.dataset.category === category;
    filter.classList.toggle("active", isActive);
    filter.setAttribute("aria-pressed", String(isActive));
  });
}

function createCategoryButton(category) {
  const button = document.createElement("button");
  button.className = "filter-button";
  button.type = "button";
  button.dataset.category = category;
  button.textContent = category;
  button.setAttribute("aria-pressed", "false");
  return button;
}

async function loadCategories() {
  const response = await fetch("/api/categories");
  if (!response.ok) throw new Error("Không thể tải danh mục bánh.");
  const result = await response.json();

  categoryFilters.replaceChildren(...result.data.map(createCategoryButton));
  categoryOptions.replaceChildren(...result.data.map((category) => {
    const option = document.createElement("option");
    option.value = category;
    return option;
  }));
  if (activeCategory !== "all" && !result.data.includes(activeCategory)) {
    selectCategory("all");
  } else {
    selectCategory(activeCategory);
  }
}

function showCake(cake) {
  document.querySelector("#dialog-image").src = cake.imageUrl;
  document.querySelector("#dialog-image").alt = cake.imageAlt || cake.name;
  document.querySelector("#dialog-category").textContent = cake.category;
  document.querySelector("#dialog-title").textContent = cake.name;
  document.querySelector("#dialog-description").textContent = cake.ingredients || cake.description || "";
  cakeDialogScrollY = window.scrollY;
  cakeDialog.showModal();
  restoreCakeDialogScrollPosition();
}

function restoreCakeDialogScrollPosition() {
  if (cakeDialogScrollY === null) return;

  const root = document.documentElement;
  const previousScrollBehavior = root.style.scrollBehavior;
  root.style.scrollBehavior = "auto";
  window.scrollTo(0, cakeDialogScrollY);
  root.style.scrollBehavior = previousScrollBehavior;
}

function handleCakeDialogClose() {
  restoreCakeDialogScrollPosition();
  cakeDialogScrollY = null;
}

function openCenteredDialog(dialog) {
  if (!dialog.open) {
    dialogScrollPositions.set(dialog, window.scrollY);
    dialog.showModal();
    window.scrollTo({ top: dialogScrollPositions.get(dialog), left: 0, behavior: "auto" });
  }
}

function restoreDialogScroll(dialog) {
  const scrollY = dialogScrollPositions.get(dialog);
  if (typeof scrollY !== "number") return;

  const previousScrollBehavior = document.documentElement.style.scrollBehavior;
  document.documentElement.style.scrollBehavior = "auto";
  window.scrollTo(0, scrollY);
  document.documentElement.style.scrollBehavior = previousScrollBehavior;
  dialogScrollPositions.delete(dialog);
}

function closeCenteredDialog(dialog) {
  if (dialog.open) dialog.close();
}

function createCakeCard(cake) {
  const shell = document.createElement("div");
  shell.className = "cake-card-shell";
  const button = document.createElement("button");
  button.className = `cake-card ${cake.aspect || "landscape"}`;
  button.type = "button";
  button.setAttribute("aria-label", `${cake.name}, danh mục ${cake.category}`);

  const image = document.createElement("img");
  image.src = cake.imageUrl;
  image.alt = cake.imageAlt || cake.name;
  image.loading = "lazy";

  const copy = document.createElement("span");
  copy.className = "cake-card-copy";

  const category = document.createElement("small");
  category.textContent = cake.category;

  const name = document.createElement("strong");
  name.textContent = cake.name;

  copy.append(category, name);
  button.append(image, copy);
  button.addEventListener("click", () => showCake(cake));

  if (manageMode) {
    const actions = document.createElement("span");
    actions.className = "cake-actions";

    const editButton = document.createElement("button");
    editButton.className = "card-action";
    editButton.type = "button";
    editButton.textContent = "Sửa";
    editButton.setAttribute("aria-label", `Sửa ${cake.name}`);
    editButton.addEventListener("click", (event) => {
      event.stopPropagation();
      openEditor(cake);
    });

    const deleteButton = document.createElement("button");
    deleteButton.className = "card-action delete-action";
    deleteButton.type = "button";
    deleteButton.textContent = "Xóa";
    deleteButton.setAttribute("aria-label", `Xóa ${cake.name}`);
    deleteButton.addEventListener("click", (event) => {
      event.stopPropagation();
      deleteCake(cake);
    });

    actions.append(editButton, deleteButton);
    shell.append(button, actions);
  } else {
    shell.append(button);
  }
  return shell;
}

async function adminFetch(url, options = {}) {
  const headers = new Headers(options.headers || {});
  headers.set("x-admin-password", sessionStorage.getItem("adminPassword") || "");
  if (options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(url, { ...options, headers });
  const result = await response.json();
  if (!response.ok) {
    if (response.status === 401) {
      sessionStorage.removeItem("adminPassword");
      manageMode = false;
      updateManagementControls();
    }
    throw new Error(result.error || "Không thể hoàn tất thao tác.");
  }
  return result;
}

function openEditor(cake = null) {
  editingCakeId = cake ? cake._id : null;
  editorForm.reset();
  clearImagePreview();
  editorError.hidden = true;
  document.querySelector("#editor-title").textContent = cake ? "Sửa thông tin bánh" : "Thêm bánh mới";
  document.querySelector("#save-button").textContent = cake ? "Lưu thay đổi" : "Lưu bánh";
  imageInput.required = !cake;

  if (cake) {
    editorForm.elements.namedItem("name").value = cake.name;
    editorForm.elements.namedItem("category").value = cake.category;
    imageUrlInput.value = cake.imageUrl;
    editorForm.elements.namedItem("ingredients").value = cake.ingredients || cake.description || "";
    setImagePreview(cake.imageUrl);
  }
  openCenteredDialog(editorDialog);
}

async function deleteCake(cake) {
  if (!window.confirm(`Bạn có chắc muốn xóa "${cake.name}" khỏi bộ sưu tập?`)) return;

  try {
    const result = await adminFetch(`/api/cakes/${encodeURIComponent(cake._id)}`, { method: "DELETE" });
    setManagementMessage(result.warning || `Đã xóa "${cake.name}".`);
    await loadCategories();
    await loadCakes();
  } catch (error) {
    setManagementMessage(error.message);
  }
}

async function loadCakes() {
  const currentRequest = ++requestNumber;
  const params = new URLSearchParams();
  if (activeCategory !== "all") params.set("category", activeCategory);
  if (searchInput.value.trim()) params.set("search", searchInput.value.trim());

  gallery.setAttribute("aria-busy", "true");
  errorState.hidden = true;
  emptyState.hidden = true;

  try {
    const response = await fetch(`/api/cakes?${params}`);
    if (!response.ok) throw new Error("Không thể tải danh sách bánh. Vui lòng thử lại.");
    const result = await response.json();
    if (currentRequest !== requestNumber) return;

    const columns = [[], [], []];
    const isFiltered = activeCategory !== "all" || searchInput.value.trim().length > 0;
    const columnCount = window.matchMedia("(max-width: 520px)").matches ? 2 : 3;
    result.data.forEach((cake, index) => {
      const columnIndex = columnCount === 2 || isFiltered
        ? index % columnCount
        : Number.isInteger(cake.column) && cake.column >= 1 && cake.column <= 3
          ? cake.column - 1
          : index % columnCount;
      columns[columnIndex].push(createCakeCard(cake));
    });

    galleryColumns.forEach((column, index) => column.replaceChildren(...columns[index]));
    countLabel.textContent = `${result.count} chiếc bánh`;
    emptyState.hidden = result.count > 0;
    emptyState.textContent = manageMode
      ? "Chưa có bánh trong danh mục này. Hãy thêm sản phẩm đầu tiên nhé."
      : "Chưa tìm thấy chiếc bánh phù hợp. Hãy thử từ khóa khác nhé.";
  } catch (error) {
    if (currentRequest !== requestNumber) return;
    errorState.textContent = error.message;
    errorState.hidden = false;
  } finally {
    if (currentRequest === requestNumber) gallery.setAttribute("aria-busy", "false");
  }
}

document.querySelector(".filters").addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;

  selectCategory(button.dataset.category);
  loadCakes();
});

searchForm.addEventListener("submit", (event) => {
  event.preventDefault();
  loadCakes();
});

searchInput.addEventListener("input", () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(loadCakes, 250);
});

contactForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(contactForm);
  const subject = `Lời nhắn từ ${formData.get("name")}`;
  const body = [
    `Tên: ${formData.get("name")}`,
    `Email: ${formData.get("email")}`,
    "",
    formData.get("message")
  ].join("\n");
  window.location.href = `mailto:xinchao@mocbanh.vn?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
});

document.querySelector("#cake-dialog .dialog-close").addEventListener("click", () => cakeDialog.close());
cakeDialog.addEventListener("close", handleCakeDialogClose);
cakeDialog.addEventListener("click", (event) => {
  if (event.target === cakeDialog) cakeDialog.close();
});

manageButton.addEventListener("click", async () => {
  if (manageMode) {
    manageMode = false;
    sessionStorage.removeItem("adminPassword");
    updateManagementControls();
    setManagementMessage("");
    await loadCakes();
    return;
  }

  const savedPassword = sessionStorage.getItem("adminPassword");
  if (savedPassword) {
    try {
      await adminFetch("/api/admin/verify", {
        method: "POST",
        body: JSON.stringify({ password: savedPassword })
      });
      manageMode = true;
      updateManagementControls();
      await loadCakes();
      return;
    } catch (error) {
      setManagementMessage(error.message);
    }
  }

  adminForm.reset();
  document.querySelector("#admin-error").hidden = true;
  openCenteredDialog(adminDialog);
  adminPasswordInput.focus();
});

adminForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const errorLabel = document.querySelector("#admin-error");
  errorLabel.hidden = true;

  try {
    await fetch("/api/admin/verify", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: adminPasswordInput.value })
    }).then(async (response) => {
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Không thể đăng nhập.");
      return result;
    });
    sessionStorage.setItem("adminPassword", adminPasswordInput.value);
    manageMode = true;
    updateManagementControls();
    adminDialog.close();
    setManagementMessage("");
    await loadCakes();
  } catch (error) {
    errorLabel.textContent = error.message;
    errorLabel.hidden = false;
  }
});

addButton.addEventListener("click", () => openEditor());

editorForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  editorError.hidden = true;
  const url = editingCakeId
    ? `/api/cakes/${encodeURIComponent(editingCakeId)}`
    : "/api/cakes";

  try {
    const result = await adminFetch(url, {
      method: editingCakeId ? "PUT" : "POST",
      body: new FormData(editorForm)
    });
    editorDialog.close();
    setManagementMessage(result.warning || (editingCakeId ? "Đã cập nhật sản phẩm." : "Đã thêm bánh mới."));
    selectCategory("all");
    searchInput.value = "";
    await loadCategories();
    await loadCakes();
  } catch (error) {
    editorError.textContent = error.message;
    editorError.hidden = false;
  }
});

function clearImagePreview() {
  if (previewObjectUrl) {
    URL.revokeObjectURL(previewObjectUrl);
    previewObjectUrl = null;
  }
  imagePreview.hidden = true;
  imagePreview.removeAttribute("src");
}

function setImagePreview(source) {
  clearImagePreview();
  imagePreview.src = source;
  imagePreview.hidden = false;
}

function updateImagePreview() {
  const file = imageInput.files[0];
  if (file) {
    if (file.size > 5 * 1024 * 1024) {
      imageInput.setCustomValidity("Ảnh không được vượt quá 5 MB.");
      clearImagePreview();
      return;
    }
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      imageInput.setCustomValidity("Chỉ chấp nhận ảnh JPG, PNG hoặc WebP.");
      clearImagePreview();
      return;
    }
    imageInput.setCustomValidity("");
    const objectUrl = URL.createObjectURL(file);
    setImagePreview(objectUrl);
    previewObjectUrl = objectUrl;
    return;
  }

  imageInput.setCustomValidity("");
  if (imageUrlInput.value) setImagePreview(imageUrlInput.value);
  else clearImagePreview();
}

imageInput.addEventListener("change", updateImagePreview);
imagePreview.addEventListener("error", () => {
  imagePreview.hidden = true;
});
editorDialog.addEventListener("close", clearImagePreview);

document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => closeCenteredDialog(button.closest("dialog")));
});

[adminDialog, editorDialog].forEach((dialog) => {
  dialog.addEventListener("close", () => restoreDialogScroll(dialog));
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) closeCenteredDialog(dialog);
  });
});

async function initialize() {
  try {
    await loadCategories();
  } catch (error) {
    errorState.textContent = error.message;
    errorState.hidden = false;
  }
  await loadCakes();
}

initialize();
