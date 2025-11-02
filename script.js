let products = [];
let cart = JSON.parse(localStorage.getItem('cart')) || [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];

const PRODUCTS_CACHE_KEY = 'zon_products_cache';
const CACHE_TIMESTAMP_KEY = 'zon_products_cache_timestamp';
const CACHE_DURATION = 1000 * 60 * 30;

function isCacheValid() {
    const timestamp = localStorage.getItem(CACHE_TIMESTAMP_KEY);
    if (!timestamp) return false;
    return Date.now() - parseInt(timestamp) < CACHE_DURATION;
}

function loadCachedProducts() {
    try {
        const cached = localStorage.getItem(PRODUCTS_CACHE_KEY);
        if (cached && isCacheValid()) {
            return JSON.parse(cached);
        }
    } catch (e) {
        console.error('Cache yuklashda xatolik:', e);
    }
    return null;
}

function saveProductsCache(productsData) {
    try {
        localStorage.setItem(PRODUCTS_CACHE_KEY, JSON.stringify(productsData));
        localStorage.setItem(CACHE_TIMESTAMP_KEY, Date.now().toString());
    } catch (e) {
        console.error('Cache saqlashda xatolik:', e);
    }
}

async function loadProducts(limit = 100, skip = 0) {
    const cached = loadCachedProducts();
    if (cached && cached.products) {
        products = cached.products;
        return { products, total: cached.total || products.length };
    }

    try {
        const response = await fetch('product.json');
        if (response.ok) {
            const data = await response.json();
            if (data.products && data.products.length > 0) {
                products = data.products;
                saveProductsCache({ products, total: data.products.length });
                return { products, total: data.products.length };
            }
        }
    } catch (err) {
        console.warn('Local product.json topilmadi, API sinab koryapmiz...');
    }

    try {
        const res = await fetch('https://dummyjson.com/products?limit=20');
        const data = await res.json();
        if (data.products) {
            products = data.products.map(p => ({
                id: p.id,
                name: p.title,
                description: p.description,
                price: Math.round(p.price * 12000),
                originalPrice: Math.round(p.price * 12000 * 1.15),
                discount: 15,
                image: p.images?.[0] || p.thumbnail,
                inStock: p.stock > 0,
                stock: p.stock,
                rating: Math.round(p.rating),
                category: p.category,
                brand: p.brand
            }));
            saveProductsCache({ products, total: products.length });
            return { products, total: products.length };
        }
    } catch (err) {
        console.error('API xatosi:', err);
    }

    return { products: [], total: 0 };
}

function saveCart() {
    localStorage.setItem('cart', JSON.stringify(cart));
    updateCartCount();
}

function saveFavorites() {
    localStorage.setItem('favorites', JSON.stringify(favorites));
    updateCartCount();
}

function loadFavoritesPage() {
    const grid = document.getElementById("favoritesGrid");
    const empty = document.getElementById("emptyFavorites");
    const items = document.getElementById("favoritesItems");

    const savedFavorites = JSON.parse(localStorage.getItem("favorites")) || [];
    const cached = JSON.parse(localStorage.getItem("zon_products_cache"));
    const allProducts = cached?.products || [];

    if (!savedFavorites.length) {
        empty.classList.remove("hidden");
        items.classList.add("hidden");
        return;
    }

    empty.classList.add("hidden");
    items.classList.remove("hidden");

    const favProducts = allProducts.filter(p => savedFavorites.includes(p.id));

    if (!favProducts.length) {
        grid.innerHTML = `<p class="text-center text-gray-400 col-span-full">Sevimli mahsulot topilmadi</p>`;
        return;
    }

    grid.innerHTML = favProducts.map(p => `
        <div data-fav-id="${p.id}" class="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-all border border-gray-100 relative">
            <div class="absolute top-3 right-3 flex items-center gap-2">
                <button onclick="toggleFavorite(${p.id})" title="Sevimlidan olib tashlash" class="p-1 rounded-full hover:bg-white hover:bg-opacity-40">
                    <i class="fas fa-heart text-red-500 text-xl" data-product-id="${p.id}"></i>
                </button>
                <button onclick="removeFromFavorites(${p.id})" title="O'chirish" class="p-1 rounded-full hover:bg-white hover:bg-opacity-40">
                    <i class="fas fa-trash-alt text-gray-500 hover:text-red-600"></i>
                </button>
            </div>
            <div class="relative bg-white h-56 flex items-center justify-center overflow-hidden">
                <img src="${p.image}" alt="${p.name}" class="max-h-full p-4 object-contain">
            </div>
            <div class="px-4 pb-4 pt-3">
                <h3 class="text-sm font-medium text-gray-900 mb-2 line-clamp-2">${p.name}</h3>
                <div class="flex justify-between items-end">
                    <div>
                        <p class="text-lg font-bold text-gray-900">${formatPrice(p.price)} сум</p>
                        ${p.originalPrice && p.originalPrice > p.price ? `<p class="text-xs text-gray-500 line-through">${formatPrice(p.originalPrice)} сум</p>` : ""}
                    </div>
                    <button onclick="addToCart(${p.id})" class="w-10 h-10 rounded-full bg-blue-500 text-white hover:bg-blue-600 flex items-center justify-center">
                        <i class="fas fa-cart-plus"></i>
                    </button>
                </div>
            </div>
        </div>
    `).join('');

    updateCartCount();
}

const originalToggleFavorite = toggleFavorite;
toggleFavorite = function (id) {
    const idx = favorites.indexOf(id);
    if (idx > -1) {
        favorites.splice(idx, 1);
        showNotification("Mahsulot like bolimidan olib tashlandi");
    } else {
        favorites.push(id);
        showNotification("Mahsulot like bolimiga qo‘shildi ");
    }
    saveFavorites();
    updateFavoriteIcons(id);

    if (document.getElementById("favoritesGrid")) loadFavoritesPage();
};

function updateCartCount() {
    const cartCount = cart.reduce((t, i) => t + i.quantity, 0);
    const cartCountEl = document.getElementById('cartCount');
    if (cartCountEl) {
        cartCountEl.textContent = cartCount;
        cartCountEl.style.display = cartCount > 0 ? 'flex' : 'none';
    }

    const favCount = favorites.length;
    const favEl = document.getElementById('favoritesCount');
    if (favEl) {
        favEl.textContent = favCount;
        favEl.style.display = favCount > 0 ? 'flex' : 'none';
    }
}

function formatPrice(price) {
    return price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}

function renderRating(r) {
    let s = '';
    for (let i = 1; i <= 5; i++) {
        s += i <= r ? '<i class="fas fa-star text-yellow-400"></i>' : '<i class="far fa-star text-gray-300"></i>';
    }
    return s;
}

function toggleFavorite(id) {
    const idx = favorites.indexOf(id);
    if (idx > -1) favorites.splice(idx, 1);
    else favorites.push(id);
    saveFavorites();
    updateFavoriteIcons(id);
}

function updateFavoriteIcons(id) {
    document.querySelectorAll(`[data-product-id="${id}"]`).forEach(icon => {
        if (favorites.includes(id)) {
            icon.classList.add('fas', 'text-red-500');
            icon.classList.remove('far', 'text-gray-400');
        } else {
            icon.classList.add('far', 'text-gray-400');
            icon.classList.remove('fas', 'text-red-500');
        }
    });
}

function addToCart(id) {
    const p = products.find(x => x.id === id);
    if (!p) return;
    const item = cart.find(x => x.id === id);
    if (item) item.quantity++;
    else
        cart.push({
            id: p.id,
            name: p.name,
            price: p.price,
            image: p.image,
            quantity: 1
        });
    saveCart();
    showNotification('Mahsulot karzinkaga qo‘shildi');
}

function removeFromCart(id) {
    cart = cart.filter(x => x.id !== id);
    saveCart();
    loadCartPage();
}

function updateCartQuantity(id, q) {
    const item = cart.find(x => x.id === id);
    if (!item) return;
    if (q <= 0) removeFromCart(id);
    else {
        item.quantity = q;
        saveCart();
        loadCartPage();
    }
}

function calculateCartTotal() {
    return cart.reduce((s, i) => s + i.price * i.quantity, 0);
}

function renderProductCard(p) {
    const fav = favorites.includes(p.id);
    const hasDiscount = p.originalPrice > p.price;
    return `
        <div class="bg-white rounded-lg shadow-sm overflow-hidden hover:shadow-md transition-all border border-gray-100">
            ${hasDiscount ? `<div class="absolute top-2 left-2 bg-red-500 text-white px-2 py-1 rounded text-xs">-${p.discount}%</div>` : ''}
            <div class="relative bg-white h-56 flex items-center justify-center overflow-hidden">
                <img src="${p.image}" alt="${p.name}" class="max-h-full p-4 object-contain">
                <button onclick="toggleFavorite(${p.id})" class="absolute top-3 right-3">
                    <i class="${fav ? 'fas text-red-500' : 'far text-gray-400'} fa-heart text-xl" data-product-id="${p.id}"></i>
                </button>
            </div>
            <div class="px-4 pb-4 pt-3">
                <h3 class="text-sm font-medium text-gray-900 mb-2 line-clamp-2">${p.name}</h3>
                <div class="flex justify-between items-end">
                    <div>
                        <p class="text-lg font-bold text-gray-900">${formatPrice(p.price)} сум</p>
                        ${hasDiscount ? `<p class="text-xs text-gray-500 line-through">${formatPrice(p.originalPrice)} сум</p>` : ''}
                    </div>
                    <button onclick="addToCart(${p.id})" class="w-10 h-10 rounded-full bg-blue-500 text-white hover:bg-blue-600 flex items-center justify-center">
                        <i class="fas fa-cart-plus"></i>
                    </button>
                </div>
            </div>
        </div>`;
}

async function loadMainPage() {
    showLoading();
    const data = await loadProducts();
    const grid = document.getElementById('productsGrid');
    if (!data.products.length) {
        grid.innerHTML = '<p class="text-center text-red-500 py-8">Mahsulotlar topilmadi</p>';
        return;
    }
    grid.innerHTML = data.products.map(renderProductCard).join('');
    updateCartCount();
}

function loadCartPage() {
    const list = document.getElementById('cartProductsList');
    const totalEl = document.getElementById('cartTotal');
    if (!cart.length) {
        document.getElementById('emptyCart')?.classList.remove('hidden');
        document.getElementById('cartItems')?.classList.add('hidden');
        return;
    }
    document.getElementById('emptyCart')?.classList.add('hidden');
    document.getElementById('cartItems')?.classList.remove('hidden');
    list.innerHTML = cart.map(item => `
        <div class="flex items-center gap-4 border-b pb-4">
            <img src="${item.image}" class="w-24 h-24 object-cover rounded">
            <div class="flex-1">
                <h3 class="font-semibold">${item.name}</h3>
                <p class="text-lg font-bold text-blue-600 mt-2">${formatPrice(item.price)} сум</p>
            </div>
            <div class="flex items-center gap-3">
                <button onclick="updateCartQuantity(${item.id}, ${item.quantity - 1})" class="bg-gray-200 w-8 h-8 rounded flex items-center justify-center"><i class="fas fa-minus"></i></button>
                <span class="text-lg font-semibold w-8 text-center">${item.quantity}</span>
                <button onclick="updateCartQuantity(${item.id}, ${item.quantity + 1})" class="bg-gray-200 w-8 h-8 rounded flex items-center justify-center"><i class="fas fa-plus"></i></button>
            </div>
            <div class="text-right">
                <p class="text-xl font-bold">${formatPrice(item.price * item.quantity)} сум</p>
                <button onclick="removeFromCart(${item.id})" class="text-red-500 hover:text-red-700 mt-2"><i class="fas fa-trash"></i></button>
            </div>
        </div>`).join('');
    totalEl.textContent = formatPrice(calculateCartTotal()) + ' сум';
    updateCartCount();
}

function showLoading() {
    const grid = document.getElementById('productsGrid');
    grid.innerHTML = `<div class="text-center py-8"><div class="animate-spin h-8 w-8 border-b-2 border-blue-600 rounded-full mx-auto"></div><p class="mt-2 text-gray-600">Yuklanmoqda...</p></div>`;
}

function showNotification(msg) {
    const n = document.createElement('div');
    n.className = 'fixed top-4 right-4 bg-green-500 text-white px-6 py-3 rounded-lg shadow-lg z-50';
    n.textContent = msg;
    document.body.appendChild(n);
    setTimeout(() => n.remove(), 3000);
}

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('productsGrid')) loadMainPage();
    if (document.getElementById('cartProductsList')) loadCartPage();
    updateCartCount();
});

window.toggleFavorite = toggleFavorite;
window.addToCart = addToCart;
window.removeFromCart = removeFromCart;
window.updateCartQuantity = updateCartQuantity;
window.loadCartPage = loadCartPage;
window.loadMainPage = loadMainPage;
window.removeFromFavorites = removeFromFavorites;
