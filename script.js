/**
 * Inventory Management System
 * Requirements: Arrays, localStorage, Linear Search, Bubble Sort
 * Validation, Error Handling, Professional Design
 */

let products = [];
let nextId = 1;
let editModeId = null;

// DOM elements
const nameInput = document.getElementById('productName');
const priceInput = document.getElementById('productPrice');
const qtyInput = document.getElementById('productQuantity');
const addBtn = document.getElementById('addButton');
const updateBtn = document.getElementById('updateButton');
const cancelBtn = document.getElementById('cancelButton');
const formAlert = document.getElementById('formAlert');
const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchButton');
const resetBtn = document.getElementById('resetButton');
const sortSelect = document.getElementById('sortSelect');
const sortBtn = document.getElementById('sortButton');
const totalCount = document.getElementById('totalCount');
const deleteAllBtn = document.getElementById('deleteAllButton');

// Modal elements
const modalOverlay = document.getElementById('modalOverlay');
const modalTitle = document.getElementById('modalTitle');
const modalMessage = document.getElementById('modalMessage');
const modalConfirmBtn = document.getElementById('modalConfirmBtn');
const modalCancelBtn = document.getElementById('modalCancelBtn');
const modalCloseBtn = document.getElementById('modalCloseBtn');

// Variables for modal callbacks
let modalCallback = null;

// ========== DATA PERSISTENCE ==========
function loadData() {
    const stored = localStorage.getItem('inventory_data');
    const storedId = localStorage.getItem('inventory_next_id');
    
    if (stored) {
        products = JSON.parse(stored);
        if (storedId) {
            nextId = parseInt(storedId);
        } else {
            let maxId = products.length > 0 ? Math.max(...products.map(p => p.id)) : 0;
            nextId = maxId + 1;
        }
    } else {
        products = [
            { id: 1, name: 'Logitech Mouse', price: 450, quantity: 12 },
            { id: 2, name: 'HP Keyboard', price: 890, quantity: 8 },
            { id: 3, name: 'Samsung Monitor', price: 5450, quantity: 5 },
            { id: 4, name: 'USB Cable', price: 120, quantity: 25 }
        ];
        nextId = 5;
    }
    if (products.length === 0) nextId = 1;
}

function saveToStorage() {
    localStorage.setItem('inventory_data', JSON.stringify(products));
    localStorage.setItem('inventory_next_id', nextId.toString());
}

// ========== MODAL FUNCTIONS ==========
function openModal(title, message, onConfirm, isDanger = true) {
    modalTitle.textContent = title;
    modalMessage.textContent = message;
    modalCallback = onConfirm;
    
    if (isDanger) {
        modalConfirmBtn.className = 'modal-btn modal-btn-danger';
    } else {
        modalConfirmBtn.className = 'modal-btn modal-btn-primary';
    }
    
    modalOverlay.classList.add('active');
}

function closeModal() {
    modalOverlay.classList.remove('active');
    modalCallback = null;
}

function confirmModal() {
    if (modalCallback) {
        modalCallback();
        modalCallback = null;
    }
    closeModal();
}

// ========== UI RENDERING ==========
function escapeHtml(str) {
    if (!str) return '';
    return str.replace(/[&<>]/g, function(m) {
        if (m === '&') return '&amp;';
        if (m === '<') return '&lt;';
        if (m === '>') return '&gt;';
        return m;
    });
}

function renderTable(data = null) {
    const displayData = data !== null ? data : products;
    
    if (displayData.length === 0) {
        tableBody.innerHTML = '<tr class="empty"><td colspan="5">No products found. Add your first product.</td></tr>';
        totalCount.textContent = `Total items: ${products.length}`;
        return;
    }
    
    let html = '';
    for (let i = 0; i < displayData.length; i++) {
        const p = displayData[i];
        html += `
            <tr>
                <td>${p.id}</td>
                <td>${escapeHtml(p.name)}</td>
                <td>₱ ${p.price.toFixed(2)}</td>
                <td>${p.quantity}</td>
                <td class="action-buttons">
                    <button class="edit-btn" data-id="${p.id}">Edit</button>
                    <button class="delete-btn" data-id="${p.id}">Delete</button>
                </td>
            </tr>
        `;
    }
    tableBody.innerHTML = html;
    totalCount.textContent = `Total items: ${products.length}`;
    
    // Attach edit button events
    document.querySelectorAll('.edit-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            handleEdit(id);
        });
    });
    
    // Attach delete button events
    document.querySelectorAll('.delete-btn').forEach(btn => {
        btn.addEventListener('click', function() {
            const id = parseInt(this.getAttribute('data-id'));
            const product = products.find(p => p.id === id);
            if (product) {
                openModal(
                    'Confirm Deletion',
                    `Are you sure you want to delete "${product.name}"? This action cannot be undone.`,
                    function() {
                        deleteProductById(id);
                    },
                    true
                );
            }
        });
    });
}

// ========== PRODUCT CRUD ==========
function deleteProductById(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    products = products.filter(p => p.id !== id);
    
    if (editModeId === id) {
        resetForm();
    }
    
    saveToStorage();
    renderTable();
    showMessage(`"${product.name}" has been removed.`, false);
    
    if (searchInput.value.trim() !== '') {
        searchInput.value = '';
    }
}

function deleteAllProducts() {
    if (products.length === 0) {
        showMessage('No products to delete.', true);
        return;
    }
    
    openModal(
        'Confirm Delete All',
        `Are you sure you want to delete ALL ${products.length} products? This action cannot be undone.`,
        function() {
            products = [];
            nextId = 1;
            saveToStorage();
            resetForm();
            renderTable();
            searchInput.value = '';
            showMessage('All products have been deleted.', false);
        },
        true
    );
}

// ========== VALIDATION ==========
function validateProduct(name, price, quantity, isEdit = false, currentId = null) {
    const trimmedName = name ? name.trim() : '';
    
    if (!trimmedName) {
        return 'Product name is required.';
    }
    if (price === '' || price === undefined || isNaN(price)) {
        return 'Valid price is required.';
    }
    if (quantity === '' || quantity === undefined || isNaN(quantity)) {
        return 'Valid quantity is required.';
    }
    
    const priceNum = parseFloat(price);
    const qtyNum = parseInt(quantity);
    
    if (priceNum < 0) {
        return 'Price cannot be negative.';
    }
    if (qtyNum < 0) {
        return 'Quantity cannot be negative.';
    }
    if (!Number.isInteger(qtyNum)) {
        return 'Quantity must be a whole number.';
    }
    
    // Duplicate prevention
    const duplicate = products.some(p => 
        p.name.toLowerCase() === trimmedName.toLowerCase() && 
        (isEdit ? p.id !== currentId : true)
    );
    
    if (duplicate) {
        return `Product "${trimmedName}" already exists. Duplicates are not allowed.`;
    }
    
    return null;
}

function showMessage(msg, isError = true) {
    formAlert.textContent = msg;
    formAlert.style.color = isError ? '#c73e3e' : '#2c6e5c';
    formAlert.style.background = isError ? '#fef0f0' : '#eef5f2';
    setTimeout(() => {
        if (formAlert.textContent === msg) {
            formAlert.textContent = '';
            formAlert.style.background = '#f8f9fa';
        }
    }, 2800);
}

function resetForm() {
    editModeId = null;
    nameInput.value = '';
    priceInput.value = '';
    qtyInput.value = '';
    addBtn.disabled = false;
    updateBtn.disabled = true;
}

function handleAdd(event) {
    event.preventDefault();
    
    const name = nameInput.value;
    const price = priceInput.value;
    const qty = qtyInput.value;
    
    const error = validateProduct(name, price, qty, false);
    if (error) {
        showMessage(error, true);
        return;
    }
    
    const newProduct = {
        id: nextId++,
        name: name.trim(),
        price: parseFloat(price),
        quantity: parseInt(qty)
    };
    
    products.push(newProduct);
    saveToStorage();
    renderTable();
    resetForm();
    showMessage(`Product "${newProduct.name}" added successfully.`, false);
    searchInput.value = '';
}

function handleEdit(id) {
    const product = products.find(p => p.id === id);
    if (!product) return;
    
    editModeId = product.id;
    nameInput.value = product.name;
    priceInput.value = product.price;
    qtyInput.value = product.quantity;
    addBtn.disabled = true;
    updateBtn.disabled = false;
    showMessage(`Editing "${product.name}". Click Update to save changes.`, false);
}

function handleUpdate() {
    if (editModeId === null) {
        showMessage('No product is being edited.', true);
        return;
    }
    
    const name = nameInput.value;
    const price = priceInput.value;
    const qty = qtyInput.value;
    
    const error = validateProduct(name, price, qty, true, editModeId);
    if (error) {
        showMessage(error, true);
        return;
    }
    
    const index = products.findIndex(p => p.id === editModeId);
    if (index === -1) {
        showMessage('Product not found.', true);
        resetForm();
        renderTable();
        return;
    }
    
    products[index] = {
        id: editModeId,
        name: name.trim(),
        price: parseFloat(price),
        quantity: parseInt(qty)
    };
    
    saveToStorage();
    renderTable();
    resetForm();
    showMessage('Product updated successfully.', false);
    searchInput.value = '';
}

// ========== LINEAR SEARCH ALGORITHM (O(n)) ==========
function linearSearch(query) {
    if (!query.trim()) return [...products];
    
    const searchTerm = query.trim().toLowerCase();
    const results = [];
    
    for (let i = 0; i < products.length; i++) {
        if (products[i].name.toLowerCase().includes(searchTerm)) {
            results.push(products[i]);
        }
    }
    return results;
}

function performSearch() {
    const keyword = searchInput.value;
    
    if (!keyword.trim()) {
        renderTable();
        showMessage('Showing all products.', false);
        return;
    }
    
    const results = linearSearch(keyword);
    
    if (results.length === 0) {
        tableBody.innerHTML = `<tr class="empty"><td colspan="5">No products matching "${escapeHtml(keyword)}" found.</td></tr>`;
        totalCount.textContent = `0 / ${products.length} items`;
        showMessage(`Search: No products match "${keyword}".`, true);
    } else {
        renderTable(results);
        showMessage(`Search found ${results.length} product(s).`, false);
    }
}

function resetSearch() {
    searchInput.value = '';
    renderTable();
    showMessage('Inventory reset to full view.', false);
}

// ========== BUBBLE SORT ALGORITHM (O(n²)) ==========
function bubbleSort(arr, compareFn) {
    const sorted = [...arr];
    const len = sorted.length;
    
    for (let i = 0; i < len - 1; i++) {
        for (let j = 0; j < len - i - 1; j++) {
            if (compareFn(sorted[j], sorted[j + 1]) > 0) {
                [sorted[j], sorted[j + 1]] = [sorted[j + 1], sorted[j]];
            }
        }
    }
    return sorted;
}

function applySort() {
    const sortType = sortSelect.value;
    let compareFn;
    
    switch (sortType) {
        case 'name_asc':
            compareFn = (a, b) => a.name.localeCompare(b.name);
            break;
        case 'name_desc':
            compareFn = (a, b) => b.name.localeCompare(a.name);
            break;
        case 'price_asc':
            compareFn = (a, b) => a.price - b.price;
            break;
        case 'price_desc':
            compareFn = (a, b) => b.price - a.price;
            break;
        case 'qty_asc':
            compareFn = (a, b) => a.quantity - b.quantity;
            break;
        case 'qty_desc':
            compareFn = (a, b) => b.quantity - a.quantity;
            break;
        default:
            compareFn = (a, b) => a.name.localeCompare(b.name);
    }
    
    const sortedProducts = bubbleSort(products, compareFn);
    products = sortedProducts;
    saveToStorage();
    renderTable();
    searchInput.value = '';
    
    const optionText = sortSelect.options[sortSelect.selectedIndex].text;
    showMessage(`Sorting (${optionText}).`, false);
}

// ========== EVENT LISTENERS ==========
document.getElementById('productForm').addEventListener('submit', handleAdd);
updateBtn.addEventListener('click', handleUpdate);
cancelBtn.addEventListener('click', resetForm);
searchBtn.addEventListener('click', performSearch);
resetBtn.addEventListener('click', resetSearch);
sortBtn.addEventListener('click', applySort);
deleteAllBtn.addEventListener('click', deleteAllProducts);

// Enter key search
searchInput.addEventListener('keypress', function(event) {
    if (event.key === 'Enter') {
        event.preventDefault();
        performSearch();
    }
});

// Modal event listeners
modalConfirmBtn.addEventListener('click', confirmModal);
modalCancelBtn.addEventListener('click', closeModal);
if (modalCloseBtn) {
    modalCloseBtn.addEventListener('click', closeModal);
}
modalOverlay.addEventListener('click', function(event) {
    if (event.target === modalOverlay) {
        closeModal();
    }
});

// ========== INITIALIZE ==========
loadData();
renderTable();
resetForm();