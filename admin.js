let adminProducts = [];
let adminOrders = [];
let adminUsers = [];

function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}


function showSection(sectionName) {
    document.querySelectorAll('.section').forEach(section => {
        section.classList.add('hidden');
    });
    document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.classList.remove('active', 'border-blue-600', 'text-blue-600');
        btn.classList.add('border-transparent');
    });
    document.getElementById(`section-${sectionName}`).classList.remove('hidden');
    const navBtn = document.getElementById(`nav-${sectionName}`);
    navBtn.classList.add('active', 'border-blue-600', 'text-blue-600');
    navBtn.classList.remove('border-transparent');

    if (sectionName === 'dashboard') {
        loadDashboard();
    } else if (sectionName === 'products') {
        loadProducts();
    } else if (sectionName === 'orders') {
        loadOrders();
    } else if (sectionName === 'users') {
        loadUsers();
    } else if (sectionName === 'stats') {
        loadStats();
    }
}

async function loadDashboard() {
    try {
        const productsResponse = await fetch('https://dummyjson.com/products?limit=1');
        const productsData = await productsResponse.json();
        document.getElementById('stat-total-products').textContent = productsData.total || 0;

        const ordersResponse = await fetch('https://dummyjson.com/carts?limit=5');
        const ordersData = await ordersResponse.json();
        const orders = ordersData.carts || [];
        document.getElementById('stat-active-orders').textContent = orders.length;

        const usersResponse = await fetch('https://dummyjson.com/users?limit=1');
        const usersData = await usersResponse.json();
        document.getElementById('stat-total-users').textContent = usersData.total || 0;

        let totalRevenue = 0;
        orders.forEach(order => {
            order.products.forEach(product => {
                totalRevenue += product.price * product.quantity;
            });
        });
        document.getElementById('stat-total-revenue').textContent = formatPrice(Math.round(totalRevenue * 12000)) + ' сум';

        const recentOrdersDiv = document.getElementById('recent-orders');
        recentOrdersDiv.innerHTML = orders.slice(0, 5).map(order => `
            <div class="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                <div>
                    <p class="font-semibold">Заказ #${order.id}</p>
                    <p class="text-sm text-gray-600">${order.products.length} товар(ов)</p>
                </div>
                <div class="text-right">
                    <p class="font-bold">${formatPrice(Math.round(order.total * 12000))} сум</p>
                    <p class="text-sm text-gray-600">${new Date(order.date).toLocaleDateString('ru-RU')}</p>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Error loading dashboard:', error);
    }
}

async function loadProducts() {
    try {
        const response = await fetch('https://dummyjson.com/products?limit=100');
        const data = await response.json();
        adminProducts = data.products;

        const categories = [...new Set(adminProducts.map(p => p.category))];
        const categoryFilter = document.getElementById('product-category-filter');
        categoryFilter.innerHTML = '<option value="">Все категории</option>' +
            categories.map(cat => `<option value="${cat}">${cat}</option>`).join('');

        renderProductsTable(adminProducts);

        document.getElementById('product-search').addEventListener('input', (e) => {
            const searchTerm = e.target.value.toLowerCase();
            const category = document.getElementById('product-category-filter').value;
            let filtered = adminProducts.filter(p =>
                p.title.toLowerCase().includes(searchTerm) &&
                (category === '' || p.category === category)
            );
            renderProductsTable(filtered);
        });

        document.getElementById('product-category-filter').addEventListener('change', (e) => {
            const category = e.target.value;
            const searchTerm = document.getElementById('product-search').value.toLowerCase();
            let filtered = adminProducts.filter(p =>
                (category === '' || p.category === category) &&
                p.title.toLowerCase().includes(searchTerm)
            );
            renderProductsTable(filtered);
        });

    } catch (error) {
        console.error('Error loading products:', error);
    }
}

function renderProductsTable(products) {
    const tbody = document.getElementById('products-table-body');
    tbody.innerHTML = products.map(product => {
        const price = Math.round(product.price * 12000);
        const discount = Math.round(product.discountPercentage || 0);
        return `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${product.id}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <img src="${product.thumbnail}" alt="${product.title}" class="w-16 h-16 object-cover rounded">
                </td>
                <td class="px-6 py-4 text-sm text-gray-900">${product.title}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${product.category}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-semibold">${formatPrice(price)} сум</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">${discount > 0 ? discount + '%' : '-'}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm">${product.stock}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="editProduct(${product.id})" class="text-blue-600 hover:text-blue-900 mr-3">
                        <i class="fas fa-edit"></i>
                    </button>
                    <button onclick="deleteProduct(${product.id})" class="text-red-600 hover:text-red-900">
                        <i class="fas fa-trash"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function loadOrders() {
    try {
        const response = await fetch('https://dummyjson.com/carts?limit=50');
        const data = await response.json();
        adminOrders = data.carts;

        renderOrdersTable(adminOrders);
    } catch (error) {
        console.error('Error loading orders:', error);
    }
}

function renderOrdersTable(orders) {
    const tbody = document.getElementById('orders-table-body');
    tbody.innerHTML = orders.map(order => {
        const total = Math.round(order.total * 12000);
        return `
            <tr>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">#${order.id}</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">User #${order.userId}</td>
                <td class="px-6 py-4 text-sm text-gray-900">${order.products.length} товар(ов)</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-semibold">${formatPrice(total)} сум</td>
                <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${new Date(order.date).toLocaleDateString('ru-RU')}</td>
                <td class="px-6 py-4 whitespace-nowrap">
                    <span class="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">Активен</span>
                </td>
                <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                    <button onclick="viewOrder(${order.id})" class="text-blue-600 hover:text-blue-900">
                        <i class="fas fa-eye"></i> Просмотр
                    </button>
                </td>
            </tr>
        `;
    }).join('');
}

async function loadUsers() {
    try {
        const response = await fetch('https://dummyjson.com/users?limit=100');
        const data = await response.json();
        adminUsers = data.users;

        renderUsersTable(adminUsers);
    } catch (error) {
        console.error('Error loading users:', error);
    }
}

function renderUsersTable(users) {
    const tbody = document.getElementById('users-table-body');
    tbody.innerHTML = users.map(user => `
        <tr>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${user.id}</td>
            <td class="px-6 py-4 whitespace-nowrap">
                <img src="${user.image}" alt="${user.firstName}" class="w-10 h-10 rounded-full object-cover">
            </td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">${user.firstName} ${user.lastName}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${user.email}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${user.phone}</td>
            <td class="px-6 py-4 text-sm text-gray-500">${user.address?.address || '-'}, ${user.address?.city || '-'}</td>
            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                <button onclick="viewUser(${user.id})" class="text-blue-600 hover:text-blue-900">
                    <i class="fas fa-eye"></i>
                </button>
            </td>
        </tr>
    `).join('');
}

async function loadStats() {
    try {
        const productsResponse = await fetch('https://dummyjson.com/products?limit=100');
        const productsData = await productsResponse.json();
        const products = productsData.products;

        const categoryStats = {};
        products.forEach(product => {
            if (!categoryStats[product.category]) {
                categoryStats[product.category] = 0;
            }
            categoryStats[product.category]++;
        });

        const categoryChart = document.getElementById('category-chart');
        categoryChart.innerHTML = Object.entries(categoryStats)
            .sort((a, b) => b[1] - a[1])
            .map(([category, count]) => `
                <div class="flex items-center justify-between">
                    <span class="text-sm font-medium">${category}</span>
                    <div class="flex items-center gap-2">
                        <div class="w-32 bg-gray-200 rounded-full h-2">
                            <div class="bg-blue-600 h-2 rounded-full" style="width: ${(count / products.length) * 100}%"></div>
                        </div>
                        <span class="text-sm font-semibold w-8 text-right">${count}</span>
                    </div>
                </div>
            `).join('');

        const topProducts = products
            .sort((a, b) => (b.rating || 0) - (a.rating || 0))
            .slice(0, 5);

        const topProductsDiv = document.getElementById('top-products');
        topProductsDiv.innerHTML = topProducts.map(product => `
            <div class="flex items-center gap-4 p-4 bg-gray-50 rounded-lg">
                <img src="${product.thumbnail}" alt="${product.title}" class="w-16 h-16 object-cover rounded">
                <div class="flex-1">
                    <p class="font-semibold text-sm">${product.title}</p>
                    <p class="text-sm text-gray-600">Рейтинг: ${product.rating || 0}/5</p>
                </div>
                <div class="text-right">
                    <p class="font-bold">${formatPrice(Math.round(product.price * 12000))} сум</p>
                </div>
            </div>
        `).join('');

    } catch (error) {
        console.error('Error loading stats:', error);
    }
}

function showProductModal(productId = null) {
    const modal = document.getElementById('product-modal');
    const title = document.getElementById('modal-title');
    const form = document.getElementById('product-form');

    if (productId) {
        title.textContent = 'Редактировать товар';
        const product = adminProducts.find(p => p.id === productId);
        if (product) {
            document.getElementById('product-id').value = product.id;
            document.getElementById('product-name').value = product.title;
            document.getElementById('product-price').value = Math.round(product.price * 12000);
            document.getElementById('product-discount').value = Math.round(product.discountPercentage || 0);
            document.getElementById('product-category').value = product.category;
            document.getElementById('product-image').value = product.thumbnail;
            document.getElementById('product-stock').value = product.stock;
            document.getElementById('product-description').value = product.description || '';
        }
    } else {
        title.textContent = 'Добавить товар';
        form.reset();
        document.getElementById('product-id').value = '';
    }

    modal.classList.remove('hidden');
}

function closeProductModal() {
    document.getElementById('product-modal').classList.add('hidden');
}

function saveProduct(event) {
    event.preventDefault();
    alert('В реальном приложении здесь будет отправка данных на сервер');
    closeProductModal();
    loadProducts();
}

function editProduct(productId) {
    showProductModal(productId);
}

function deleteProduct(productId) {
    if (confirm('Вы уверены, что хотите удалить этот товар?')) {
        alert('В реальном приложении здесь будет удаление товара на сервере');
        loadProducts();
    }
}

function viewOrder(orderId) {
    const order = adminOrders.find(o => o.id === orderId);
    if (order) {
        alert(`Заказ #${order.id}\nТоваров: ${order.products.length}\nСумма: ${formatPrice(Math.round(order.total * 12000))} сум`);
    }
}

function viewUser(userId) {
    const user = adminUsers.find(u => u.id === userId);
    if (user) {
        alert(`Пользователь: ${user.firstName} ${user.lastName}\nEmail: ${user.email}\nТелефон: ${user.phone}`);
    }
}

function logout() {
    if (confirm('Вы действительно хотите выйти?')) {
        window.location.href = 'index.html';
    }
}

document.addEventListener('DOMContentLoaded', function () {
    loadDashboard();
});

