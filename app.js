/* =========================================
  app.js - JS thuần (dễ đọc - kiểu sinh viên)
  Chức năng chính:
  - Danh sách sản phẩm (menu)
  - Topping (cộng thêm tiền)
  - Thêm vào giỏ hàng (localStorage)
  - Trang checkout: tăng/giảm số lượng, xoá, tính tiền
  - Coupon: SINHVIEN (giảm 10%) hoặc FREESHIP (free ship)
========================================= */

/* ---------- Dữ liệu sản phẩm (hard-code cho đơn giản) ---------- */
const PRODUCTS = [
  {
    id: "nam",
    name: "Bánh mì nấm",
    price: 20000,
    type: "thit",
    typeLabel: "Bánh mì thịt",
    img: "images/nam.jpg",
    desc: "Nấm xào thơm, thêm rau dưa giòn giòn, hợp ăn sáng nhẹ."
  },
  {
    id: "dacbiet",
    name: "Bánh mì đặc biệt",
    price: 30000,
    type: "dacbiet",
    typeLabel: "Đặc biệt",
    img: "images/dacbiet.jpg",
    desc: "Full topping cơ bản: pate + thịt + chả + đồ chua, no căng bụng."
  },
  {
    id: "chalua",
    name: "Bánh mì chả lụa",
    price: 25000,
    type: "thit",
    typeLabel: "Bánh mì thịt",
    img: "images/chalua.jpg",
    desc: "Chả lụa mềm, kèm rau thơm và tương ớt (tuỳ chọn cay)."
  },
  {
    id: "opla",
    name: "Bánh mì ốp la",
    price: 22000,
    type: "trung",
    typeLabel: "Bánh mì trứng",
    img: "images/opla.jpg",
    desc: "Trứng ốp la lòng đào (tuỳ), thêm pate nhẹ cho béo."
  },
  {
    id: "chacaa",
    name: "Bánh mì chả cá",
    price: 24000,
    type: "ca",
    typeLabel: "Bánh mì cá",
    img: "images/chacaa.jpg",
    desc: "Chả cá chiên nóng, thêm dưa leo, đồ chua ăn rất bắt."
  },
  {
    id: "thuong",
    name: "Bánh mì thường",
    price: 18000,
    type: "thit",
    typeLabel: "Bánh mì thịt",
    img: "images/thuong.jpg",
    desc: "Gọn nhẹ - rẻ - nhanh. Phù hợp sinh viên cuối tháng 😄"
  }
];

/* ---------- Dữ liệu topping ---------- */
const TOPPINGS = [
  { id: "pate", name: "Pate", price: 3000 },
  { id: "phomai", name: "Phô mai", price: 5000 },
  { id: "xucxich", name: "Xúc xích", price: 6000 },
  { id: "trung", name: "Trứng thêm", price: 5000 },
  { id: "cha", name: "Chả thêm", price: 6000 },
  { id: "ot", name: "Ớt (0đ)", price: 0 },
];

/* ---------- LocalStorage key ---------- */
const CART_KEY = "banhmi_cart_v1";

/* ---------- Helper: format tiền ---------- */
function formatVND(n) {
  // format kiểu 12.000đ (đơn giản)
  return n.toLocaleString("vi-VN") + "đ";
}

/* ---------- Lấy giỏ hàng từ localStorage ---------- */
function getCart() {
  const raw = localStorage.getItem(CART_KEY);
  if (!raw) {
    // cấu trúc giỏ cho dễ dùng
    return {
      items: [],          // danh sách item
      couponCode: ""      // mã coupon đang áp dụng
    };
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    // nếu lỗi parse thì reset luôn
    return { items: [], couponCode: "" };
  }
}

/* ---------- Lưu giỏ hàng ---------- */
function saveCart(cart) {
  localStorage.setItem(CART_KEY, JSON.stringify(cart));
}

/* ---------- Xoá toàn bộ giỏ ---------- */
function clearCart() {
  saveCart({ items: [], couponCode: "" });
}

/* ---------- Tính tổng số lượng để hiện badge ---------- */
function updateCartCount() {
  const cart = getCart();
  const totalQty = cart.items.reduce((sum, it) => sum + it.qty, 0);
  const badge = document.getElementById("cartCount");
  if (badge) badge.textContent = totalQty;
}

/* ---------- Topping: lấy danh sách topping đang tick ---------- */
function getSelectedToppings() {
  const checked = document.querySelectorAll(".topping-check:checked");
  const ids = Array.from(checked).map(x => x.value);
  return TOPPINGS.filter(t => ids.includes(t.id));
}

/* ---------- Topping: xoá tick topping ---------- */
function clearSelectedToppings() {
  const checked = document.querySelectorAll(".topping-check");
  checked.forEach(c => c.checked = false);
}

/* ---------- Render topping ở menu.html ---------- */
function renderToppingOptions() {
  const area = document.getElementById("toppingArea");
  if (!area) return;

  area.innerHTML = TOPPINGS.map(t => {
    return `
      <div class="topping">
        <label>
          <span>
            <input class="topping-check" type="checkbox" value="${t.id}">
            ${t.name}
          </span>
          <b>${t.price === 0 ? "0đ" : "+" + formatVND(t.price)}</b>
        </label>
      </div>
    `;
  }).join("");
}

/* ---------- Render sản phẩm ở menu.html ---------- */
function renderProducts() {
  const list = document.getElementById("productList");
  if (!list) return;

  const searchText = (document.getElementById("searchInput")?.value || "").trim().toLowerCase();
  const filterType = document.getElementById("typeSelect")?.value || "all";

  // lọc theo search + type
  let data = PRODUCTS.filter(p => {
    const hay = (p.name + " " + p.desc).toLowerCase();
    const matchSearch = hay.includes(searchText);
    const matchType = (filterType === "all") ? true : (p.type === filterType);
    return matchSearch && matchType;
  });

  if (data.length === 0) {
    list.innerHTML = `<div class="card">Không tìm thấy sản phẩm phù hợp 😭</div>`;
    return;
  }

  list.innerHTML = data.map(p => {
    return `
      <div class="card product">
        <img class="product__img" src="${p.img}" alt="${p.name}">
        <div>
          <p class="product__title">${p.name}</p>
          <p class="product__desc">${p.desc}</p>
        </div>

        <div class="product__meta">
          <span class="tag">${p.typeLabel}</span>
          <span class="price">${formatVND(p.price)}</span>
        </div>

        <!-- Nút thêm giỏ -->
        <button class="btn" onclick="addToCartFromMenu('${p.id}')">Thêm vào giỏ</button>
      </div>
    `;
  }).join("");
}

/* ---------- Thêm vào giỏ từ menu ---------- */
function addToCartFromMenu(productId) {
  const product = PRODUCTS.find(p => p.id === productId);
  if (!product) return;

  const cart = getCart();

  // lấy topping đang chọn
  const toppings = getSelectedToppings();

  // tạo “key” để phân biệt cùng sản phẩm nhưng topping khác nhau
  // Ví dụ: chalua|pate,trung
  const toppingKey = toppings.map(t => t.id).sort().join(",");
  const itemKey = product.id + "|" + toppingKey;

  // giá topping cộng thêm
  const toppingPrice = toppings.reduce((s, t) => s + t.price, 0);

  // tìm xem item đã tồn tại chưa => tăng số lượng
  const existing = cart.items.find(it => it.key === itemKey);

  if (existing) {
    existing.qty += 1;
  } else {
    cart.items.push({
      key: itemKey,
      productId: product.id,
      name: product.name,
      basePrice: product.price,         // giá gốc
      toppingList: toppings,            // mảng topping
      toppingPrice: toppingPrice,       // tổng giá topping
      qty: 1
    });
  }

  saveCart(cart);
  updateCartCount();

  // cho cảm giác “đã thêm”
  alert("Đã thêm vào giỏ ✅");
}

/* ---------- Tăng/giảm số lượng trong checkout ---------- */
function changeQty(itemKey, delta) {
  const cart = getCart();
  const it = cart.items.find(x => x.key === itemKey);
  if (!it) return;

  it.qty += delta;

  // nếu qty <=0 thì xoá luôn
  if (it.qty <= 0) {
    cart.items = cart.items.filter(x => x.key !== itemKey);
  }

  saveCart(cart);
  renderCart();
  updateCartCount();
}

/* ---------- Xoá 1 item ---------- */
function removeItem(itemKey) {
  const cart = getCart();
  cart.items = cart.items.filter(x => x.key !== itemKey);
  saveCart(cart);
  renderCart();
  updateCartCount();
}

/* ---------- Áp dụng coupon (lưu vào localStorage) ---------- */
function applyCoupon(code) {
  const cart = getCart();
  cart.couponCode = (code || "").toUpperCase(); // cho đồng bộ
  saveCart(cart);

  const msg = document.getElementById("couponMsg");
  if (!msg) return;

  if (!cart.couponCode) {
    msg.textContent = "Đã xoá mã.";
    return;
  }

  if (cart.couponCode === "SINHVIEN") {
    msg.textContent = "Áp dụng SINHVIEN: giảm 10% ✅";
  } else if (cart.couponCode === "FREESHIP") {
    msg.textContent = "Áp dụng FREESHIP: miễn phí ship ✅";
  } else {
    msg.textContent = "Mã không hợp lệ (demo).";
  }
}

/* ---------- Tính tiền (subtotal/discount/ship/total) ---------- */
function calcBill(cart) {
  const subtotal = cart.items.reduce((sum, it) => {
    const itemPrice = it.basePrice + it.toppingPrice; // giá 1 cái (có topping)
    return sum + itemPrice * it.qty;
  }, 0);

  // ship mặc định (demo)
  let ship = 15000;

  // discount
  let discount = 0;
  const code = (cart.couponCode || "").toUpperCase();

  if (code === "SINHVIEN") {
    discount = Math.round(subtotal * 0.10);
  }

  if (code === "FREESHIP") {
    ship = 0;
  }

  // nếu giỏ trống thì ship = 0 cho hợp lý
  if (cart.items.length === 0) ship = 0;

  const total = subtotal - discount + ship;

  return { subtotal, discount, ship, total };
}

/* ---------- Render giỏ hàng ở checkout.html ---------- */
function renderCart() {
  const area = document.getElementById("cartList");
  if (!area) return;

  const cart = getCart();

  if (cart.items.length === 0) {
    area.innerHTML = `<div class="muted">Giỏ hàng trống. Qua Menu để mua nhé 😄</div>`;
  } else {
    area.innerHTML = cart.items.map(it => {
      const toppingText = (it.toppingList && it.toppingList.length > 0)
        ? it.toppingList.map(t => `${t.name}`).join(", ")
        : "Không topping";

      const onePrice = it.basePrice + it.toppingPrice;
      const lineTotal = onePrice * it.qty;

      return `
        <div class="cart-item">
          <div class="cart-item__top">
            <div>
              <p class="cart-item__name">${it.name}</p>
              <p class="cart-item__sub">Topping: ${toppingText}</p>
              <p class="cart-item__sub">Giá 1 cái: <b>${formatVND(onePrice)}</b></p>
            </div>
            <button class="btn btn--ghost" onclick="removeItem('${it.key}')">Xoá</button>
          </div>

          <div class="qty">
            <button onclick="changeQty('${it.key}', -1)">-</button>
            <span>${it.qty}</span>
            <button onclick="changeQty('${it.key}', 1)">+</button>

            <div style="margin-left:auto; font-weight:700">
              ${formatVND(lineTotal)}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  // render bill
  const bill = calcBill(cart);

  const subEl = document.getElementById("subTotal");
  const disEl = document.getElementById("discount");
  const shipEl = document.getElementById("shipFee");
  const totEl = document.getElementById("grandTotal");

  if (subEl) subEl.textContent = formatVND(bill.subtotal);
  if (disEl) disEl.textContent = "-" + formatVND(bill.discount);
  if (shipEl) shipEl.textContent = formatVND(bill.ship);
  if (totEl) totEl.textContent = formatVND(bill.total);

  // hiển thị msg coupon nếu có
  const msg = document.getElementById("couponMsg");
  if (msg) {
    if (!cart.couponCode) msg.textContent = "Chưa dùng mã.";
    else if (cart.couponCode === "SINHVIEN") msg.textContent = "Đang áp dụng SINHVIEN: -10% ✅";
    else if (cart.couponCode === "FREESHIP") msg.textContent = "Đang áp dụng FREESHIP: miễn ship ✅";
    else msg.textContent = "Mã không hợp lệ (demo).";
  }

  // set input coupon theo dữ liệu lưu
  const input = document.getElementById("couponInput");
  if (input) input.value = cart.couponCode || "";
}