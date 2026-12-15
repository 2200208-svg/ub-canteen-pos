// Initial Menu & Stock (Flow 13 & 14)
let inventory = JSON.parse(localStorage.getItem('ub_inventory')) || [
  { id: 1, name: 'Chicken Adobo w/ Rice', price: 65, startStock: 30, stock: 30 },
  { id: 2, name: 'Pork Sisig w/ Rice', price: 75, startStock: 25, stock: 25 },
  { id: 3, name: 'Pancit Canton', price: 45, startStock: 20, stock: 4 },
  { id: 4, name: 'Bottled Water', price: 20, startStock: 50, stock: 50 },
  { id: 5, name: 'Iced Tea', price: 25, startStock: 40, stock: 0 }
];

let orders = JSON.parse(localStorage.getItem('ub_orders')) || [];
let orderCounter = parseInt(localStorage.getItem('ub_order_counter')) || 101;
let openingFund = parseFloat(localStorage.getItem('ub_opening_fund')) || 500;

let currentOrder = [];
let selectedOrderId = null;

function saveData() {
  localStorage.setItem('ub_inventory', JSON.stringify(inventory));
  localStorage.setItem('ub_orders', JSON.stringify(orders));
  localStorage.setItem('ub_order_counter', orderCounter.toString());
  localStorage.setItem('ub_opening_fund', openingFund.toString());
}

// Role Login & Access Control
function login() {
  const role = document.getElementById('roleSelect').value;
  const pin = document.getElementById('pinInput').value;
  if (pin !== '1234') return alert('Invalid PIN. Use 1234 for demo.');
  localStorage.setItem('ub_role', role);
  window.location.href = 'pos.html';
}

function logout() {
  localStorage.removeItem('ub_role');
  window.location.href = 'index.html';
}

function showAuthorizedRoleView(role) {
  const roleSectionMap = {
    counter: 'counterTab',
    cashier: 'cashierTab',
    manager: 'managerTab'
  };

  const targetId = roleSectionMap[role];
  if (!targetId) {
    window.location.href = 'index.html';
    return;
  }

  // Hide and remove unauthorized sections so each role only sees their own interface
  Object.entries(roleSectionMap).forEach(([key, sectionId]) => {
    const section = document.getElementById(sectionId);
    if (!section) return;
    if (key === role) {
      section.classList.add('active');
    } else {
      section.remove();
    }
  });
}

// =========================================================
// FLOWS 1, 3, 5, 6, 7: COUNTER STAFF & KITCHEN ORDER TICKETS
// =========================================================
function renderMenu() {
  const grid = document.getElementById('menuGrid');
  if (!grid) return;

  document.getElementById('nextOrderPreview').textContent = orderCounter;
  document.getElementById('slipOrderNum').textContent = orderCounter;

  grid.innerHTML = inventory.map(item => `
    <button class="menu-btn" ${item.stock <= 0 ? 'disabled' : ''} onclick="addToOrder(${item.id})">
      <span>${item.name}</span>
      <strong>₱${item.price.toFixed(2)}</strong>
      <small>${item.stock > 0 ? item.stock + ' available' : 'SOLD OUT'}</small>
    </button>
  `).join('');
}

function addToOrder(id) {
  const item = inventory.find(i => i.id === id);
  const existing = currentOrder.find(i => i.id === id);
  if (existing) {
    if (existing.qty >= item.stock) return alert('Not enough stock remaining!');
    existing.qty++;
  } else {
    currentOrder.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
  }
  renderCurrentOrder();
}

function removeFromCurrentOrder(id) {
  currentOrder = currentOrder.filter(i => i.id !== id);
  renderCurrentOrder();
}

function renderCurrentOrder() {
  const list = document.getElementById('currentOrderList');
  if (!list) return;

  let total = 0;
  list.innerHTML = currentOrder.map(item => {
    total += item.price * item.qty;
    return `
      <li>
        <span>${item.qty}x ${item.name}</span>
        <span>
          ₱${(item.price * item.qty).toFixed(2)}
          <button class="btn-danger btn-sm no-print" onclick="removeFromCurrentOrder(${item.id})">x</button>
        </span>
      </li>
    `;
  }).join('');

  document.getElementById('counterTotal').textContent = total.toFixed(2);
}

function clearCurrentOrder() {
  currentOrder = [];
  renderCurrentOrder();
}

function submitOrder() {
  if (currentOrder.length === 0) return alert('Please select at least one food item.');

  const total = currentOrder.reduce((sum, i) => sum + i.price * i.qty, 0);
  const newOrder = {
    id: orderCounter,
    items: [...currentOrder],
    total,
    paymentStatus: 'Unpaid',
    kitchenStatus: 'Preparing',
    time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  };

  orders.unshift(newOrder);
  orderCounter++;
  saveData();

  alert(`Order Slip #${newOrder.id} created!\nSend customer to Cashier & Kitchen ticket dispatched.`);
  clearCurrentOrder();
  renderAll();
}

function renderKitchenTickets() {
  const grid = document.getElementById('kitchenTicketsGrid');
  if (!grid) return;

  const activeTickets = orders.filter(o => o.kitchenStatus !== 'Served');
  if (activeTickets.length === 0) {
    grid.innerHTML = '<p class="muted">No active kitchen orders right now.</p>';
    return;
  }

  grid.innerHTML = activeTickets.map(order => `
    <div class="kot-card">
      <div class="flex-between">
        <strong>Order #${order.id}</strong>
        <span class="badge-status ${order.paymentStatus === 'Paid' ? 'status-paid' : 'status-unpaid'}">
          ${order.paymentStatus}
        </span>
      </div>
      <div style="font-size:0.8rem; color:#6b7280; margin:0.25rem 0;">Time: ${order.time}</div>
      <ul style="margin:0.5rem 0 0.75rem 1.1rem; font-size:0.88rem;">
        ${order.items.map(i => `<li>${i.qty}x ${i.name}</li>`).join('')}
      </ul>
      <div class="flex-between">
        <span class="badge-status ${order.kitchenStatus === 'Ready' ? 'status-ready' : 'status-preparing'}">
          ${order.kitchenStatus}
        </span>
        ${order.kitchenStatus === 'Preparing'
          ? `<button class="btn-sm" onclick="updateKitchenStatus(${order.id}, 'Ready')">Mark Ready</button>`
          : `<button class="btn-sm btn-secondary" onclick="updateKitchenStatus(${order.id}, 'Served')">Mark Served</button>`
        }
      </div>
    </div>
  `).join('');
}

function updateKitchenStatus(id, status) {
  const order = orders.find(o => o.id === id);
  if (order) {
    order.kitchenStatus = status;
    saveData();
    renderKitchenTickets();
  }
}

// =========================================================
// FLOWS 2, 4, 9, 10, 11, 12: CASHIER CHECKOUT & DRAWER
// =========================================================
function setOpeningFund() {
  const val = parseFloat(document.getElementById('openingFundInput').value);
  if (isNaN(val) || val < 0) return alert('Enter a valid amount.');
  openingFund = val;
  document.getElementById('openingFundInput').value = '';
  saveData();
  renderAll();
}

function getDrawerBalance() {
  const paidOrders = orders.filter(o => o.paymentStatus === 'Paid');
  const totalSales = paidOrders.reduce((sum, o) => sum + o.total, 0);
  return openingFund + totalSales;
}

function renderCashier() {
  const container = document.getElementById('pendingOrdersList');
  if (!container) return;

  document.getElementById('displayOpeningFund').textContent = openingFund.toFixed(2);
  document.getElementById('displayDrawerBalance').textContent = getDrawerBalance().toFixed(2);

  const unpaid = orders.filter(o => o.paymentStatus === 'Unpaid');
  if (unpaid.length === 0) {
    container.innerHTML = '<p class="muted" style="margin-top:0.75rem;">No unpaid order slips waiting.</p>';
    return;
  }

  container.innerHTML = unpaid.map(order => `
    <div style="border:1px solid #e5e7eb; padding:0.75rem; border-radius:6px; margin-top:0.75rem;">
      <div class="flex-between">
        <strong>Order Slip #${order.id}</strong>
        <strong>₱${order.total.toFixed(2)}</strong>
      </div>
      <div style="font-size:0.85rem; color:#4b5563; margin-top:0.25rem;">
        ${order.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
      </div>
      <div class="btn-group">
        <button class="btn-sm" onclick="selectForCheckout(${order.id})">Process Bill</button>
        <button class="btn-sm btn-danger" onclick="cancelOrder(${order.id})">Void Order</button>
      </div>
    </div>
  `).join('');
}

function cancelOrder(id) {
  orders = orders.filter(o => o.id !== id);
  if (selectedOrderId === id) {
    selectedOrderId = null;
    document.getElementById('paymentControls').style.display = 'none';
    document.getElementById('selectedCheckoutDetails').innerHTML = '<p class="muted">Order voided.</p>';
  }
  saveData();
  renderAll();
}

function selectForCheckout(id) {
  selectedOrderId = id;
  const order = orders.find(o => o.id === id);
  document.getElementById('officialReceiptBox').style.display = 'none';

  document.getElementById('selectedCheckoutDetails').innerHTML = `
    <p><strong>Order Bill Details — Slip #${order.id}</strong> (${order.time})</p>
    <ul class="item-list">
      ${order.items.map(i => `<li><span>${i.qty}x ${i.name}</span><span>₱${(i.price * i.qty).toFixed(2)}</span></li>`).join('')}
    </ul>
  `;
  document.getElementById('checkoutTotal').textContent = order.total.toFixed(2);
  document.getElementById('cashReceived').value = '';
  document.getElementById('changeAmount').textContent = '0.00';
  document.getElementById('drawerWarning').textContent = '';
  document.getElementById('paymentControls').style.display = 'block';
}

function calculateChange() {
  const order = orders.find(o => o.id === selectedOrderId);
  if (!order) return;

  const cash = parseFloat(document.getElementById('cashReceived').value) || 0;
  const change = Math.max(0, cash - order.total);
  document.getElementById('changeAmount').textContent = change.toFixed(2);

  const drawer = getDrawerBalance();
  const warnEl = document.getElementById('drawerWarning');
  if (change > drawer) {
    warnEl.textContent = `⚠️ Warning: Change needed (₱${change.toFixed(2)}) exceeds current cash drawer balance (₱${drawer.toFixed(2)})!`;
  } else {
    warnEl.textContent = '';
  }
}

function completePayment() {
  const order = orders.find(o => o.id === selectedOrderId);
  if (!order) return;

  const cash = parseFloat(document.getElementById('cashReceived').value) || 0;
  if (cash < order.total) return alert('Insufficient cash payment tendered.');

  const change = cash - order.total;

  // Deduct stock upon payment confirmation
  order.items.forEach(orderedItem => {
    const invItem = inventory.find(i => i.id === orderedItem.id);
    if (invItem) invItem.stock = Math.max(0, invItem.stock - orderedItem.qty);
  });

  order.paymentStatus = 'Paid';
  order.cashTendered = cash;
  order.changeGiven = change;

  // Issue Official Receipt (Flow 4)
  const receiptBox = document.getElementById('officialReceiptBox');
  receiptBox.style.display = 'block';
  receiptBox.innerHTML = `
    <strong>UB CANTEEN - OFFICIAL RECEIPT</strong><br>
    Order #: ${order.id} | Time: ${order.time}<br>
    ------------------------------------<br>
    ${order.items.map(i => `${i.qty}x ${i.name} ... ₱${(i.price * i.qty).toFixed(2)}`).join('<br>')}<br>
    ------------------------------------<br>
    TOTAL DUE: ₱${order.total.toFixed(2)}<br>
    CASH PAID: ₱${cash.toFixed(2)}<br>
    CHANGE:    ₱${change.toFixed(2)}<br>
    <em>Thank you!</em>
  `;

  selectedOrderId = null;
  document.getElementById('paymentControls').style.display = 'none';
  document.getElementById('selectedCheckoutDetails').innerHTML = '<p class="text-green"><strong>✓ Payment Confirmed!</strong></p>';

  saveData();
  renderAll();
}

// =========================================================
// FLOWS 8, 13, 14, 16, 17: MANAGER & STOCK ALERTS
// =========================================================
function addNewMenuItem() {
  const name = document.getElementById('newItemName').value.trim();
  const price = parseFloat(document.getElementById('newItemPrice').value);
  const stock = parseInt(document.getElementById('newItemStock').value);

  if (!name || isNaN(price) || price <= 0 || isNaN(stock) || stock < 0) {
    return alert('Please enter a valid item name, price, and beginning stock.');
  }

  inventory.push({
    id: Date.now(),
    name,
    price,
    startStock: stock,
    stock
  });

  document.getElementById('newItemName').value = '';
  document.getElementById('newItemPrice').value = '';
  document.getElementById('newItemStock').value = '';

  saveData();
  renderAll();
  alert(`${name} added to menu!`);
}

function updateItemRow(id) {
  const item = inventory.find(i => i.id === id);
  if (!item) return;

  const newPrice = parseFloat(document.getElementById(`price_${id}`).value);
  const newStart = parseInt(document.getElementById(`start_${id}`).value);
  const newRem = parseInt(document.getElementById(`rem_${id}`).value);

  if (isNaN(newPrice) || isNaN(newStart) || isNaN(newRem)) return alert('Invalid numbers.');

  item.price = newPrice;
  item.startStock = newStart;
  item.stock = newRem;

  saveData();
  renderAll();
  alert(`Updated ${item.name}!`);
}

function resetNewDay() {
  if (!confirm('Start a new day? This clears today\'s orders and resets remaining stock to Beginning Stock.')) return;
  orders = [];
  orderCounter = 101;
  inventory.forEach(item => {
    item.stock = item.startStock;
  });
  saveData();
  renderAll();
}

function renderAlerts() {
  const globalAlerts = document.getElementById('globalStockAlerts');
  if (!globalAlerts) return;

  let alerts = [];
  inventory.forEach(item => {
    if (item.stock === 0) {
      alerts.push(`${item.name} is SOLD OUT!`);
    } else if (item.stock <= 5) {
      alerts.push(`${item.name} is running low (${item.stock} left).`);
    }
  });

  globalAlerts.innerHTML = alerts.map(msg => `<div class="alert-banner">⚠️ Stock Availability Alert: ${msg}</div>`).join('');
}

function renderManager() {
  const tbody = document.getElementById('inventoryTableBody');
  if (!tbody) return;

  tbody.innerHTML = inventory.map(item => {
    let status = 'In Stock';
    if (item.stock === 0) status = 'SOLD OUT';
    else if (item.stock <= 5) status = 'LOW STOCK';

    return `
      <tr>
        <td><strong>${item.name}</strong></td>
        <td><input type="number" id="price_${item.id}" value="${item.price}"></td>
        <td><input type="number" id="start_${item.id}" value="${item.startStock}"></td>
        <td><input type="number" id="rem_${item.id}" value="${item.stock}"></td>
        <td><strong>${status}</strong></td>
        <td class="no-print"><button class="btn-sm" onclick="updateItemRow(${item.id})">Save</button></td>
      </tr>
    `;
  }).join('');

  // End-of-Day Sales Summary (Flow 16)
  const paidOrders = orders.filter(o => o.paymentStatus === 'Paid');
  const totalItems = paidOrders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0);
  const totalCash = paidOrders.reduce((sum, o) => sum + o.total, 0);

  document.getElementById('eodOrders').textContent = paidOrders.length;
  document.getElementById('eodItems').textContent = totalItems;
  document.getElementById('eodOpeningFund').textContent = openingFund.toFixed(2);
  document.getElementById('eodCash').textContent = totalCash.toFixed(2);
}

// Initial Load & Strict Role Routing
function renderAll() {
  const role = localStorage.getItem('ub_role');
  const roleDisplay = document.getElementById('activeRoleDisplay');

  if (roleDisplay) {
    if (!role) {
      window.location.href = 'index.html';
      return;
    }
    const labels = {
      counter: 'CANTEEN STAFF (COUNTER & KITCHEN)',
      cashier: 'CANTEEN STAFF (CASHIER)',
      manager: 'CANTEEN MANAGER'
    };
    roleDisplay.textContent = labels[role] || role.toUpperCase();
  }

  renderAlerts();
  renderMenu();
  renderCurrentOrder();
  renderKitchenTickets();
  renderCashier();
  renderManager();
}

window.addEventListener('DOMContentLoaded', () => {
  if (document.getElementById('activeRoleDisplay')) {
    const role = localStorage.getItem('ub_role');
    if (!role) {
      window.location.href = 'index.html';
      return;
    }
    showAuthorizedRoleView(role);
  }
  renderAll();
});