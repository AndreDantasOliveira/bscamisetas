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
let shippingQuotes = [];
let selectedShipping = null;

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
  resetShipping("O carrinho foi alterado. Calcule o frete novamente.");
  quantity = 1;
  document.getElementById("quantity").textContent = quantity;
  renderCart();
  showToast();
}

function renderCart() {
  if (!cart.length) {
    shippingQuotes = [];
    selectedShipping = null;
    const options = document.getElementById("shippingOptions");
    const status = document.getElementById("shippingStatus");
    if (options) options.innerHTML = "";
    if (status) status.textContent = "";
  }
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
  updateOrderTotal();
}


function updateOrderTotal() {
  const subtotal = cart.reduce((sum, item) => sum + item.quantity * PRICE, 0);
  const freight = selectedShipping ? Number(selectedShipping.price) : 0;
  document.getElementById("shippingTotalRow").hidden = !selectedShipping;
  document.getElementById("shippingTotal").textContent = money(freight);
  document.getElementById("grandTotal").textContent = money(subtotal + freight);
}

function resetShipping(message = "") {
  shippingQuotes = [];
  selectedShipping = null;
  const status = document.getElementById("shippingStatus");
  const options = document.getElementById("shippingOptions");
  if (status) {
    status.textContent = message;
    status.className = "shipping-status";
  }
  if (options) options.innerHTML = "";
  const totalRow = document.getElementById("shippingTotalRow");
  if (totalRow) totalRow.hidden = true;
  const total = document.getElementById("shippingTotal");
  if (total) total.textContent = money(0);
  const grand = document.getElementById("grandTotal");
  if (grand) {
    const subtotal = cart.reduce((sum, item) => sum + item.quantity * PRICE, 0);
    grand.textContent = money(subtotal);
  }
}

function formatCep(value) {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return digits.length > 5 ? digits.slice(0, 5) + "-" + digits.slice(5) : digits;
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[char]);
}

function renderShippingOptions() {
  const box = document.getElementById("shippingOptions");
  if (!shippingQuotes.length) {
    box.innerHTML = "";
    return;
  }

  box.innerHTML = shippingQuotes.map((quote, index) => {
    const carrier = quote.company && quote.company.name ? quote.company.name : "";
    const delivery = quote.delivery_time
      ? `${quote.delivery_time} dia(s) útil(eis)` : "Prazo não informado";
    const name = escapeHtml(quote.name || "Entrega");
    const company = carrier ? ` · ${escapeHtml(carrier)}` : "";
    const price = money(Number(quote.price));
    return `
      <label class="shipping-option">
        <input type="radio" name="shippingMethod" value="${index}">
        <span class="shipping-option-info">
          <strong>${name}${company}</strong>
          <small>${delivery}</small>
        </span>
        <strong class="shipping-price">${price}</strong>
      </label>`;
  }).join("");

  box.querySelectorAll('input[name="shippingMethod"]').forEach(input => {
    input.addEventListener("change", () => {
      selectedShipping = shippingQuotes[Number(input.value)];
      box.querySelectorAll(".shipping-option").forEach(option => option.classList.remove("selected"));
      input.closest(".shipping-option").classList.add("selected");
      updateOrderTotal();
    });
  });
}

async function calculateShipping() {
  const cepInput = document.getElementById("destinationCep");
  const status = document.getElementById("shippingStatus");
  const button = document.getElementById("calculateShipping");
  const cep = cepInput.value.replace(/\D/g, "");

  if (!cart.length) {
    status.textContent = "Adicione pelo menos um produto ao carrinho antes de calcular o frete.";
    status.className = "shipping-status error";
    return;
  }
  if (!/^\d{8}$/.test(cep)) {
    status.textContent = "Digite um CEP válido com 8 números.";
    status.className = "shipping-status error";
    cepInput.focus();
    return;
  }

  button.disabled = true;
  button.textContent = "Calculando...";
  status.textContent = "Consultando opções de entrega...";
  status.className = "shipping-status";
  resetShipping();
  status.textContent = "Consultando opções de entrega...";

  try {
    const response = await fetch("/.netlify/functions/calcular-frete", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postal_code: cep })
    });
    const result = await response.json();

    if (!response.ok) {
      const detail = result.details ? ` (${result.details})` : "";
      throw new Error((result.error || "Não foi possível consultar o frete.") + detail);
    }

    shippingQuotes = (result.quotes || []).filter(quote =>
      !quote.has_error && Number.isFinite(Number(quote.price)) && Number(quote.price) >= 0
    );

    if (!shippingQuotes.length) {
      const serviceErrors = (result.quotes || [])
        .filter(quote => quote.has_error && quote.error)
        .map(quote => `${quote.name || "Serviço"}: ${quote.error}`)
        .join(" | ");
      status.textContent = serviceErrors
        ? `Nenhuma modalidade disponível. ${serviceErrors}`
        : "A SuperFrete não retornou modalidades disponíveis para esse CEP e pacote.";
      status.className = "shipping-status error";
      return;
    }

    status.textContent = "Escolha uma opção de entrega:";
    status.className = "shipping-status success";
    renderShippingOptions();
  } catch (error) {
    status.textContent = error.message || "Erro ao calcular o frete. Tente novamente.";
    status.className = "shipping-status error";
  } finally {
    button.disabled = false;
    button.textContent = "Calcular";
  }
}

function changeItem(index, delta) {
  cart[index].quantity += delta;
  resetShipping("O carrinho foi alterado. Calcule o frete novamente.");
  if (cart[index].quantity <= 0) cart.splice(index, 1);
  renderCart();
}
function removeItem(index) {
  cart.splice(index, 1);
  resetShipping("O carrinho foi alterado. Calcule o frete novamente.");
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
document.getElementById("destinationCep").addEventListener("input", event => {
  event.target.value = formatCep(event.target.value);
});
document.getElementById("calculateShipping").onclick = calculateShipping;
document.getElementById("checkout").onclick = () => {
  alert("Checkout será desenvolvido na próxima etapa.");
};

renderOptions();
renderCart();
