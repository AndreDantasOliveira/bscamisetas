const PRICE = 49.90;
const colors = {
  "Preto": { hex: "#171717" },
  "Bege": { hex: "#c8b69c" },
  "Branco": { hex: "#f4f3ef" },
  "Marrom": { hex: "#3b1828" },
  "Cinza": { hex: "#707070" }
};
const sizes = ["P", "M", "G", "GG", "GGG"];

let selectedColor = "Marrom";
let selectedSize = "M";
let quantity = 1;
let cart = [];

const canvas = document.getElementById("productCanvas");
const ctx = canvas.getContext("2d", { willReadFrequently: true });
const source = new Image();
source.src = "assets/camiseta-pima-modelo.png";

source.onload = () => {
  canvas.width = source.naturalWidth;
  canvas.height = source.naturalHeight;
  renderProduct();
};

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

// Recolore a área escura da camiseta preservando luz, sombra e textura da foto.
function renderProduct() {
  if (!source.complete || !source.naturalWidth) return;
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = img.data;
  const target = hexRgb(colors[selectedColor].hex);

  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i+1], b = data[i+2];
    const max = Math.max(r,g,b), min = Math.min(r,g,b);
    const lum = 0.2126*r + 0.7152*g + 0.0722*b;
    const sat = max === 0 ? 0 : (max-min)/max;

    // A camiseta original é a região escura e levemente saturada.
    // O fundo é claro, então fica preservado.
    if (lum < 145 && sat > 0.08) {
      const normalized = Math.max(0.38, Math.min(1.0, lum / 105));
      const mix = selectedColor === "Branco"
        ? Math.min(1, 0.82 + (lum / 255) * 0.18)
        : 0.92;
      data[i]   = target[0] * normalized * mix;
      data[i+1] = target[1] * normalized * mix;
      data[i+2] = target[2] * normalized * mix;
    }
  }
  ctx.putImageData(img, 0, 0);
}

function renderOptions() {
  const colorBox = document.getElementById("colorOptions");
  colorBox.innerHTML = Object.entries(colors).map(([name, c]) =>
    `<button class="color-choice ${name === selectedColor ? "selected" : ""}"
      title="${name}" aria-label="${name}" style="background:${c.hex}" data-color="${name}"></button>`
  ).join("");

  colorBox.querySelectorAll(".color-choice").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedColor = btn.dataset.color;
      document.getElementById("selectedColorName").textContent = selectedColor;
      renderOptions();
      renderProduct();
    });
  });

  const sizeBox = document.getElementById("sizeOptions");
  sizeBox.innerHTML = sizes.map(s =>
    `<button class="size-choice ${s === selectedSize ? "selected" : ""}" data-size="${s}">${s}</button>`
  ).join("");

  sizeBox.querySelectorAll(".size-choice").forEach(btn => {
    btn.addEventListener("click", () => {
      selectedSize = btn.dataset.size;
      renderOptions();
    });
  });
}

function money(v) {
  return v.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function addToCart() {
  const existing = cart.find(i => i.color === selectedColor && i.size === selectedSize);
  if (existing) existing.quantity += quantity;
  else cart.push({ color: selectedColor, size: selectedSize, quantity });
  quantity = 1;
  document.getElementById("quantity").textContent = quantity;
  renderCart();
  showToast();
}

function renderCart() {
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  document.getElementById("cartCount").textContent = count;
  const list = document.getElementById("cartItems");

  if (!cart.length) {
    list.innerHTML = '<div class="empty">Seu carrinho está vazio.<br>Escolha uma cor e um tamanho para começar.</div>';
  } else {
    list.innerHTML = cart.map((item, index) => `
      <div class="cart-item">
        <div>
          <h3>Camiseta Pima</h3>
          <p>Cor: ${item.color}</p>
          <p>Tamanho: ${item.size}</p>
          <div class="item-controls">
            <button onclick="changeItem(${index}, -1)">−</button>
            <strong>${item.quantity}</strong>
            <button onclick="changeItem(${index}, 1)">+</button>
            <button class="remove" onclick="removeItem(${index})">Remover</button>
          </div>
        </div>
        <strong>${money(item.quantity * PRICE)}</strong>
      </div>
    `).join("");
  }

  const subtotal = cart.reduce((sum, i) => sum + i.quantity * PRICE, 0);
  document.getElementById("subtotal").textContent = money(subtotal);
}

function changeItem(index, delta) {
  cart[index].quantity += delta;
  if (cart[index].quantity <= 0) cart.splice(index, 1);
  renderCart();
}
function removeItem(index) {
  cart.splice(index, 1);
  renderCart();
}
function showToast() {
  const t = document.getElementById("toast");
  t.classList.add("show");
  setTimeout(() => t.classList.remove("show"), 1800);
}
function openCart() {
  document.getElementById("cart").classList.add("open");
  document.getElementById("overlay").classList.add("open");
}
function closeCart() {
  document.getElementById("cart").classList.remove("open");
  document.getElementById("overlay").classList.remove("open");
}

document.getElementById("plus").onclick = () => {
  quantity++;
  document.getElementById("quantity").textContent = quantity;
};
document.getElementById("minus").onclick = () => {
  if (quantity > 1) quantity--;
  document.getElementById("quantity").textContent = quantity;
};
document.getElementById("addToCart").onclick = addToCart;
document.getElementById("openCart").onclick = openCart;
document.getElementById("closeCart").onclick = closeCart;
document.getElementById("overlay").onclick = closeCart;
document.getElementById("checkout").onclick = () => {
  alert("Checkout será desenvolvido na próxima etapa.");
};

renderOptions();
renderCart();
