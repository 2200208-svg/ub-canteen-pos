let inventory = JSON.parse(localStorage.getItem('ub_inventory')) || [
  { id: 1, name: 'Chicken Adobo w/ Rice', price: 65, startStock: 30, stock: 30 },
  { id: 2, name: 'Pork Sisig w/ Rice', price: 75, startStock: 25, stock: 25 },
  { id: 3, name: 'Pancit Canton', price: 45, startStock: 20, stock: 4 },
  { id: 4, name: 'Bottled Water', price: 20, startStock: 50, stock: 50 },
  { id: 5, name: 'Iced Tea', price: 25, startStock: 40, stock: 0 }
];

let pendingOrders = JSON.parse(localStorage.getItem('ub_pending')) || [];
let completedOrders = JSON.parse(localStorage.getItem('ub_completed')) || [];
let currentOrder = [];
let selectedOrderId = null;

function saveData() {
  localStorage.setItem('ub_inventory', JSON.stringify(inventory));
  localStorage.setItem('ub_pending', JSON.stringify(pendingOrders));
  localStorage.setItem('ub_completed', JSON.stringify(completedOrders));
}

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

function switchTab(tabId) {
  document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
  document.getElementById(tabId).classList.add('active');
  renderAll();
}

function renderMenu() {
  const grid = document.getElementById('menuGrid');
  if (!grid) return;
  grid.innerHTML = inventory.map(item => `
    <button class="menu-btn" ${item.stock <= 0 ? 'disabled' : ''} onclick="addToOrder(${item.id})">
      <div>${item.name}</div>
      <strong>₱${item.price.toFixed(2)}</strong>
      <div style="font-size:0.75rem;">${item.stock > 0 ? item.stock + ' left' : 'SOLD OUT'}</div>
    </button>
  `).join('');
}

function addToOrder(id) {
  const item = inventory.find(i => i.id === id);
  const existing = currentOrder.find(i => i.id === id);
  if (existing) {
    if (existing.qty >= item.stock) return alert('Not enough stock!');
    existing.qty++;
  } else {
    currentOrder.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
  }
  renderCurrentOrder();
}

function renderCurrentOrder() {
  const list = document.getElementById('currentOrderList');
  if (!list) return;
  let total = 0;
  list.innerHTML = currentOrder.map(item => {
    total += item.price * item.qty;
    return `<li><span>${item.qty}x ${item.name}</span><span>₱${(item.price * item.qty).toFixed(2)}</span></li>`;
  }).join('');
  document.getElementById('counterTotal').textContent = total.toFixed(2);
}

function clearCurrentOrder() {
  currentOrder = [];
  renderCurrentOrder();
}

function sendToCashier() {
  if (currentOrder.length === 0) return alert('Add items first.');
  const orderNum = Math.floor(100 + Math.random() * 900);
  document.getElementById('slipOrderNum').textContent = orderNum;
  const total = currentOrder.reduce((sum, i) => sum + i.price * i.qty, 0);

  pendingOrders.push({ id: orderNum, items: [...currentOrder], total });
  saveData();
  window.print();
  clearCurrentOrder();
  alert(`Order #${orderNum} sent to Cashier!`);
}

function renderPendingOrders() {
  const container = document.getElementById('pendingOrdersList');
  if (!container) return;
  if (pendingOrders.length === 0) {
    container.innerHTML = '<p style="margin-top:1rem;color:#6b7280;">No pending orders.</p>';
    return;
  }
  container.innerHTML = pendingOrders.map(order => `
    <div style="border:1px solid #e5e7eb; padding:0.75rem; border-radius:6px; margin-top:0.75rem;">
      <strong>Order #${order.id}</strong> — ₱${order.total.toFixed(2)}
      <div style="font-size:0.85rem; color:#4b5563;">
        ${order.items.map(i => `${i.qty}x ${i.name}`).join(', ')}
      </div>
      <div class="btn-group">
        <button onclick="selectForCheckout(${order.id})">Select to Pay</button>
        <button class="btn-danger" onclick="cancelOrder(${order.id})">Cancel Order</button>
      </div>
    </div>
  `).join('');
}

function cancelOrder(id) {
  pendingOrders = pendingOrders.filter(o => o.id !== id);
  if (selectedOrderId === id) {
    selectedOrderId = null;
    document.getElementById('paymentControls').style.display = 'none';
  }
  saveData();
  renderPendingOrders();
}

function selectForCheckout(id) {
  selectedOrderId = id;
  const order = pendingOrders.find(o => o.id === id);
  document.getElementById('selectedCheckoutDetails').innerHTML = `
    <p><strong>Order #${order.id}</strong></p>
    <ul>${order.items.map(i => `<li>${i.qty}x ${i.name} - ₱${(i.price * i.qty).toFixed(2)}</li>`).join('')}</ul>
  `;
  document.getElementById('checkoutTotal').textContent = order.total.toFixed(2);
  document.getElementById('cashReceived').value = '';
  document.getElementById('changeAmount').textContent = '0.00';
  document.getElementById('paymentControls').style.display = 'block';
}

function calculateChange() {
  const order = pendingOrders.find(o => o.id === selectedOrderId);
  if (!order) return;
  const cash = parseFloat(document.getElementById('cashReceived').value) || 0;
  const change = Math.max(0, cash - order.total);
  document.getElementById('changeAmount').textContent = change.toFixed(2);
}

function completePayment() {
  const order = pendingOrders.find(o => o.id === selectedOrderId);
  const cash = parseFloat(document.getElementById('cashReceived').value) || 0;
  if (cash < order.total) return alert('Insufficient cash tendered.');

  order.items.forEach(orderedItem => {
    const invItem = inventory.find(i => i.id === orderedItem.id);
    if (invItem) invItem.stock = Math.max(0, invItem.stock - orderedItem.qty);
  });

  completedOrders.push(order);
  pendingOrders = pendingOrders.filter(o => o.id !== selectedOrderId);
  selectedOrderId = null;
  document.getElementById('paymentControls').style.display = 'none';
  document.getElementById('selectedCheckoutDetails').innerHTML = '<p>Payment completed!</p>';
  saveData();
  renderAll();
}

function renderInventoryAndReport() {
  const tbody = document.getElementById('inventoryTableBody');
  const alertBox = document.getElementById('lowStockAlerts');
  if (!tbody) return;

  let alerts = [];
  tbody.innerHTML = inventory.map(item => {
    let status = 'In Stock';
    if (item.stock === 0) {
      status = 'SOLD OUT';
      alerts.push(`${item.name} is SOLD OUT!`);
    } else if (item.stock <= 5) {
      status = 'LOW STOCK';
      alerts.push(`${item.name} is running low (${item.stock} left).`);
    }
    return `<tr>
      <td>${item.name}</td>
      <td>₱${item.price}</td>
      <td>${item.startStock}</td>
      <td>${item.stock}</td>
      <td><strong>${status}</strong></td>
    </tr>`;
  }).join('');

  alertBox.innerHTML = alerts.map(msg => `<div class="alert-banner">⚠️ ${msg}</div>`).join('');

  const totalOrders = completedOrders.length;
  const totalItems = completedOrders.reduce((sum, o) => sum + o.items.reduce((s, i) => s + i.qty, 0), 0);
  const totalCash = completedOrders.reduce((sum, o) => sum + o.total, 0);

  document.getElementById('eodOrders').textContent = totalOrders;
  document.getElementById('eodItems').textContent = totalItems;
  document.getElementById('eodCash').textContent = totalCash.toFixed(2);
}

function renderAll() {
  const role = localStorage.getItem('ub_role') || 'Staff';
  const roleDisplay = document.getElementById('activeRoleDisplay');
  if (roleDisplay) roleDisplay.textContent = role.toUpperCase();
  renderMenu();
  renderCurrentOrder();
  renderPendingOrders();
  renderInventoryAndReport();
}

renderAll();