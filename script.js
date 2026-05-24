/* ==========================================================================
   Venova Home — Full Stack Frontend Controller
   Vanilla JavaScript Integrated with Express/MongoDB API
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {

    // Define Local Backend API endpoint
    const API_BASE = 'http://localhost:5000/api';

    /* ==========================================================================
       1. Auth State Management (Local Session Storage)
       ========================================================================== */
    function getToken() {
        return localStorage.getItem('venova_jwt_token');
    }

    function saveToken(token) {
        localStorage.setItem('venova_jwt_token', token);
    }

    function clearToken() {
        localStorage.removeItem('venova_jwt_token');
    }

    function getUser() {
        const userJson = localStorage.getItem('venova_user_profile');
        return userJson ? JSON.parse(userJson) : null;
    }

    function saveUser(user) {
        localStorage.setItem('venova_user_profile', JSON.stringify(user));
    }

    function clearUser() {
        localStorage.removeItem('venova_user_profile');
    }

    function isUserLoggedIn() {
        return !!getToken();
    }

    /* ==========================================================================
       2. DOM Selection
       ========================================================================== */
    // Header & Navigation Menu
    const header = document.getElementById('header');
    const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
    const mobileMenuOverlay = document.getElementById('mobile-menu-overlay');
    const mobileLinks = document.querySelectorAll('.mobile-link');
    
    // Header User Profile Action Button
    const profileToggleBtn = document.getElementById('profile-toggle');
    const navUserNameLabel = document.getElementById('nav-user-name');
    const navLogoutBtn = document.getElementById('logout-btn');

    // Cart Drawer Elements
    const cartToggleBtn = document.getElementById('cart-toggle');
    const cartCloseBtn = document.getElementById('cart-close');
    const cartDrawerOverlay = document.getElementById('cart-drawer-overlay');
    const cartDrawer = document.getElementById('cart-drawer');
    const cartItemsList = document.getElementById('cart-items-list');
    const cartEmptyMessage = document.getElementById('cart-empty-message');
    const cartDrawerFooter = document.getElementById('cart-drawer-footer');
    const cartSubtotalPrice = document.getElementById('cart-subtotal-price');
    const cartBadgeCount = document.getElementById('nav-container'); // Dynamic Badge Count Box
    const cartBadgeCountLabel = document.getElementById('cart-badge-count');
    const cartTitleCountLabel = document.getElementById('cart-title-count');
    const cartContinueShopping = document.getElementById('cart-continue-shopping');
    const checkoutButton = document.getElementById('checkout-button');

    // Cart Drawer Shipping Address Fields
    const streetInput = document.getElementById('ship-street');
    const cityInput = document.getElementById('ship-city');
    const postalInput = document.getElementById('ship-postal');
    const countryInput = document.getElementById('ship-country');

    // Authentication Modal Elements
    const authModalOverlay = document.getElementById('auth-modal-overlay');
    const authModal = document.getElementById('auth-modal');
    const authCloseBtn = document.getElementById('auth-close');
    const tabLoginBtn = document.getElementById('tab-login-btn');
    const tabRegisterBtn = document.getElementById('tab-register-btn');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const loginErrorMsg = document.getElementById('login-error-msg');
    const registerErrorMsg = document.getElementById('register-error-msg');

    // Catalog & Notifications
    const productGridContainer = document.getElementById('product-grid-container');
    const toastContainer = document.getElementById('toast-container');
    const newsletterForm = document.getElementById('newsletter-form');

    // Local runtime variables
    let cartItems = [];
    let catalogProducts = [];

    /* ==========================================================================
       3. Dynamic Toast System
       ========================================================================== */
    function showToast(message, actionText = '') {
        const toast = document.createElement('div');
        toast.className = 'toast';
        
        let contentHtml = `<span>${message}</span>`;
        if (actionText) {
            contentHtml += `<span class="toast-accent">${actionText}</span>`;
        }
        
        toast.innerHTML = contentHtml;
        toastContainer.appendChild(toast);

        // Slide out after 3.2 seconds
        setTimeout(() => {
            toast.classList.add('removing');
            toast.addEventListener('animationend', () => {
                toast.remove();
            });
        }, 3200);
    }

    /* ==========================================================================
       4. Fetch & Render Dynamic Catalog
       ========================================================================== */
    async function loadCatalogProducts() {
        try {
            productGridContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--color-text-muted);">
                    Retrieving signature masterworks...
                </div>
            `;

            const response = await fetch(`${API_BASE}/products`);
            const data = await response.json();

            if (data.success) {
                catalogProducts = data.products;
                renderCatalogGrid(catalogProducts);
            } else {
                throw new Error(data.message || 'Could not fetch catalog products.');
            }
        } catch (error) {
            console.error('[Catalog Error]:', error);
            productGridContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--color-error); font-weight: 500;">
                    Catalog products could not be loaded: ${error.message}
                </div>
            `;
        }
    }

    function renderCatalogGrid(products) {
        if (!products || products.length === 0) {
            productGridContainer.innerHTML = `
                <div style="grid-column: 1/-1; text-align: center; padding: 40px; color: var(--color-text-muted);">
                    The catalog is currently empty.
                </div>
            `;
            return;
        }

        productGridContainer.innerHTML = products.map(product => {
            const isOutOfStock = product.stock <= 0;
            
            // Format dynamic stock label
            let stockHtml = '';
            if (isOutOfStock) {
                stockHtml = `<span class="product-stock out-of-stock">Out of Stock</span>`;
            } else if (product.stock <= 5) {
                stockHtml = `<span class="product-stock">Only ${product.stock} left in stock</span>`;
            } else {
                stockHtml = `<span class="product-stock" style="color: var(--color-text-muted); font-weight: 400;">In Stock</span>`;
            }

            return `
                <div class="product-card fade-in-section is-visible" data-id="${product._id}">
                    <div class="product-img-wrapper">
                        <img src="${product.image}" alt="${product.name}" class="product-img">
                        ${isOutOfStock 
                            ? '' 
                            : `<button class="add-to-cart-overlay-btn" data-id="${product._id}">Add to Cart</button>`
                        }
                    </div>
                    <div class="product-details">
                        <div class="product-header">
                            <h3 class="product-title">${product.name}</h3>
                            <span class="product-price">$${product.price}</span>
                        </div>
                        <p class="product-desc">${product.description}</p>
                        ${stockHtml}
                        ${isOutOfStock 
                            ? `<button class="btn-add-cart-mobile" style="background-color: var(--color-border); border-color: var(--color-border); cursor: not-allowed;" disabled>Sold Out</button>` 
                            : `<button class="btn-add-cart-mobile" data-id="${product._id}">Add to Cart</button>`
                        }
                    </div>
                </div>
            `;
        }).join('');

        // Attach event listeners to newly rendered products
        const addCartButtons = productGridContainer.querySelectorAll('.add-to-cart-overlay-btn, .btn-add-cart-mobile');
        addCartButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const productId = btn.getAttribute('data-id');
                handleAddToCartAction(productId);
            });
        });
    }

    /* ==========================================================================
       5. Dynamic Cart Operations (MDB API Synchronized)
       ========================================================================== */
    function formatCurrency(amount) {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: 'USD',
            minimumFractionDigits: 0,
            maximumFractionDigits: 0
        }).format(amount);
    }

    function toggleCart(open = true) {
        if (open) {
            cartDrawer.classList.add('active');
            cartDrawerOverlay.classList.add('active');
            document.body.style.overflow = 'hidden'; // Lock back scroll
        } else {
            cartDrawer.classList.remove('active');
            cartDrawerOverlay.classList.remove('active');
            document.body.style.overflow = '';
        }
    }

    // Main checkout trigger wrapper checking authentication first
    function handleAddToCartAction(productId) {
        if (!isUserLoggedIn()) {
            showToast('PLEASE AUTHENTICATE ACCOUNT FIRST');
            toggleAuthModal(true);
        } else {
            addProductToCartServer(productId);
        }
    }

    // GET /api/cart with Bearer Token Headers
    async function fetchCartServer() {
        if (!isUserLoggedIn()) return;

        try {
            const response = await fetch(`${API_BASE}/cart`, {
                method: 'GET',
                headers: {
                    'Authorization': `Bearer ${getToken()}`
                }
            });

            const data = await response.json();
            if (response.ok && data.success) {
                cartItems = data.cart;
                renderCartList();
                updateCartBadgeTotals();
            } else {
                throw new Error(data.message || 'Cart sync failed.');
            }
        } catch (error) {
            console.error('[Cart Fetch Error]:', error);
        }
    }

    // POST /api/cart with quantity additions
    async function addProductToCartServer(productId) {
        try {
            const response = await fetch(`${API_BASE}/cart`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify({ productId, quantity: 1 })
            });

            const data = await response.json();
            if (response.ok && data.success) {
                cartItems = data.cart;
                renderCartList();
                updateCartBadgeTotals();
                
                // Fetch target item details for visual alerts
                const product = catalogProducts.find(p => p._id === productId);
                if (product) {
                    showToast(`${product.name}`, 'ADDED TO BASKET');
                }
                
                // Show drawer on item added
                setTimeout(() => toggleCart(true), 400);
            } else {
                throw new Error(data.message || 'Could not sync item addition.');
            }
        } catch (error) {
            showToast('STOCK ALLOCATION EXCEEDED', 'FAILED');
            console.error('[Cart Add Error]:', error);
        }
    }

    // POST /api/cart with specific override updates
    async function updateQuantityServer(productId, newQty) {
        try {
            const response = await fetch(`${API_BASE}/cart`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify({ productId, quantity: newQty, setQuantity: true })
            });

            const data = await response.json();
            if (response.ok && data.success) {
                cartItems = data.cart;
                renderCartList();
                updateCartBadgeTotals();
            } else {
                throw new Error(data.message || 'Could not update item quantity.');
            }
        } catch (error) {
            showToast('STOCK ALLOCATION LIMIT EXCEEDED', 'WARNING');
            console.error('[Cart Update Error]:', error);
        }
    }

    // DELETE /api/cart/:productId
    async function removeFromCartServer(productId) {
        try {
            const response = await fetch(`${API_BASE}/cart/${productId}`, {
                method: 'DELETE',
                headers: {
                    'Authorization': `Bearer ${getToken()}`
                }
            });

            const data = await response.json();
            if (response.ok && data.success) {
                cartItems = data.cart;
                renderCartList();
                updateCartBadgeTotals();
                showToast('ITEM REMOVED FROM BASKET');
            } else {
                throw new Error(data.message || 'Could not remove item.');
            }
        } catch (error) {
            console.error('[Cart Remove Error]:', error);
        }
    }

    // Synchronize totals in Cart badge and titles
    function updateCartBadgeTotals() {
        let totalItems = 0;
        cartItems.forEach(item => {
            totalItems += item.quantity;
        });

        cartBadgeCountLabel.textContent = totalItems;
        cartTitleCountLabel.textContent = totalItems;

        if (totalItems === 0) {
            cartBadgeCountLabel.style.display = 'none';
        } else {
            cartBadgeCountLabel.style.display = 'flex';
        }
    }

    // Rebuild Cart HTML rows
    function renderCartList() {
        const currentRows = cartItemsList.querySelectorAll('.cart-item');
        currentRows.forEach(el => el.remove());

        if (!cartItems || cartItems.length === 0) {
            cartEmptyMessage.style.display = 'flex';
            cartDrawerFooter.style.display = 'none';
            return;
        }

        cartEmptyMessage.style.display = 'none';
        cartDrawerFooter.style.display = 'block';

        let subtotal = 0;

        cartItems.forEach(item => {
            const product = item.productId;
            if (!product) return; // Guard reference deletes

            subtotal += product.price * item.quantity;

            const itemRow = document.createElement('div');
            itemRow.className = 'cart-item';
            itemRow.innerHTML = `
                <div class="cart-item-img-wrapper">
                    <img src="${product.image}" alt="${product.name}" class="cart-item-img">
                </div>
                <div class="cart-item-details">
                    <div class="cart-item-meta">
                        <div>
                            <h4 class="cart-item-title">${product.name}</h4>
                            <p class="product-desc" style="font-size: 0.75rem; margin-top: 2px;">${product.category}</p>
                        </div>
                        <span class="cart-item-price">${formatCurrency(product.price)}</span>
                    </div>
                    <div class="cart-item-controls">
                        <div class="quantity-selector">
                            <button class="quantity-btn dec-qty" data-id="${product._id}">-</button>
                            <span class="quantity-num">${item.quantity}</span>
                            <button class="quantity-btn inc-qty" data-id="${product._id}">+</button>
                        </div>
                        <button class="cart-item-remove-btn" data-id="${product._id}">Remove</button>
                    </div>
                </div>
            `;

            cartItemsList.appendChild(itemRow);
        });

        cartSubtotalPrice.textContent = formatCurrency(subtotal);
    }

    // Handle cart drawer operational clicks using event delegation
    cartItemsList.addEventListener('click', (e) => {
        const target = e.target;
        const productId = target.getAttribute('data-id');
        if (!productId) return;

        // Fetch corresponding item
        const item = cartItems.find(i => i.productId._id === productId);
        if (!item) return;

        if (target.classList.contains('inc-qty')) {
            updateQuantityServer(productId, item.quantity + 1);
        } else if (target.classList.contains('dec-qty')) {
            if (item.quantity - 1 <= 0) {
                removeFromCartServer(productId);
            } else {
                updateQuantityServer(productId, item.quantity - 1);
            }
        } else if (target.classList.contains('cart-item-remove-btn')) {
            removeFromCartServer(productId);
        }
    });

    /* ==========================================================================
       6. Authentication Panels Modal Controls
       ========================================================================== */
    function toggleAuthModal(open = true) {
        if (open) {
            authModalOverlay.classList.add('active');
            authModal.classList.add('active');
            document.body.style.overflow = 'hidden';
        } else {
            authModalOverlay.classList.remove('active');
            authModal.classList.remove('active');
            document.body.style.overflow = '';
            
            // Clear errors and form entries on close
            loginForm.reset();
            registerForm.reset();
            loginErrorMsg.style.display = 'none';
            registerErrorMsg.style.display = 'none';
        }
    }

    profileToggleBtn.addEventListener('click', () => {
        if (isUserLoggedIn()) {
            const user = getUser();
            showToast('LOGGED IN AS', user ? user.name.toUpperCase() : 'GUEST');
        } else {
            toggleAuthModal(true);
        }
    });

    authCloseBtn.addEventListener('click', () => toggleAuthModal(false));
    authModalOverlay.addEventListener('click', () => toggleAuthModal(false));

    // Tab switcher layout shifts
    tabLoginBtn.addEventListener('click', () => {
        tabLoginBtn.classList.add('active');
        tabRegisterBtn.classList.remove('active');
        loginForm.classList.add('active');
        registerForm.classList.remove('active');
    });

    tabRegisterBtn.addEventListener('click', () => {
        tabRegisterBtn.classList.add('active');
        tabLoginBtn.classList.remove('active');
        registerForm.classList.add('active');
        loginForm.classList.remove('active');
    });

    // POST /api/auth/register submit
    registerForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        registerErrorMsg.style.display = 'none';

        const name = document.getElementById('reg-name').value.trim();
        const email = document.getElementById('reg-email').value.trim();
        const password = document.getElementById('reg-password').value;

        try {
            const response = await fetch(`${API_BASE}/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, email, password })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Successful signup
                saveToken(data.token);
                saveUser(data.user);
                updateNavbarState();
                toggleAuthModal(false);
                showToast('SYSTEM ACCOUNT CREATED', 'WELCOME');
                fetchCartServer(); // Retrieve user cart immediately
            } else {
                throw new Error(data.message || 'Register transaction failed.');
            }
        } catch (err) {
            registerErrorMsg.textContent = err.message;
            registerErrorMsg.style.display = 'block';
        }
    });

    // POST /api/auth/login submit
    loginForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        loginErrorMsg.style.display = 'none';

        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;

        try {
            const response = await fetch(`${API_BASE}/auth/login`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Successful login
                saveToken(data.token);
                saveUser(data.user);
                updateNavbarState();
                toggleAuthModal(false);
                showToast('SYSTEM LOGIN COMPLETED', 'SUCCESS');
                fetchCartServer(); // Sync cart
            } else {
                throw new Error(data.message || 'Login credentials invalid.');
            }
        } catch (err) {
            loginErrorMsg.textContent = err.message;
            loginErrorMsg.style.display = 'block';
        }
    });

    // Handle logout operations
    navLogoutBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        clearToken();
        clearUser();
        cartItems = [];
        updateCartBadgeTotals();
        renderCartList();
        updateNavbarState();
        showToast('SYSTEM ACCOUNT DISCONNECTED', 'BYE');
        toggleCart(false);
    });

    // Synchronize navbar layout text
    function updateNavbarState() {
        if (isUserLoggedIn()) {
            const user = getUser();
            navUserNameLabel.textContent = user ? user.name.split(' ')[0] : 'Member';
            navLogoutBtn.style.display = 'inline-flex';
        } else {
            navUserNameLabel.textContent = 'Sign In';
            navLogoutBtn.style.display = 'none';
        }
    }

    /* ==========================================================================
       7. Razorpay Checkout Integrations (POST verify checkouts)
       ========================================================================== */
    async function executeRazorpayCheckout() {
        // Validation guards
        if (!isUserLoggedIn()) {
            showToast('SIGN IN REQUIRED', 'CHECKOUT');
            toggleAuthModal(true);
            return;
        }

        if (!cartItems || cartItems.length === 0) {
            showToast('YOUR BASKET IS EMPTY');
            return;
        }

        // Parse street shipping address
        const street = streetInput.value.trim();
        const city = cityInput.value.trim();
        const postal = postalInput.value.trim();
        const country = countryInput.value.trim();

        if (!street || !city || !postal || !country) {
            showToast('SHIPPING ADDRESS REQUIRED', 'ADDRESS');
            streetInput.focus();
            return;
        }

        const address = { street, city, postalCode: postal, country };

        // Calculate USD cart subtotal
        let cartTotalUSD = 0;
        cartItems.forEach(item => {
            if (item.productId) {
                cartTotalUSD += item.productId.price * item.quantity;
            }
        });

        try {
            checkoutButton.textContent = 'Preparing Order...';
            checkoutButton.disabled = true;

            // 1. POST /api/payment/create-order
            const response = await fetch(`${API_BASE}/payment/create-order`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify({ amount: cartTotalUSD })
            });

            const data = await response.json();
            
            if (!response.ok || !data.success) {
                throw new Error(data.message || 'Razorpay order creation failed.');
            }

            const user = getUser();

            // 2. Open standard Razorpay Checkout Modal
            const checkoutOptions = {
                key: data.key_id,
                amount: data.amount,
                currency: 'INR',
                name: 'Venova Home Systems',
                description: 'Bespoke Architectural Furnishing',
                order_id: data.order_id,
                handler: async function (paymentResponse) {
                    await verifyCheckoutPayment(paymentResponse, address);
                },
                prefill: {
                    name: user ? user.name : '',
                    email: user ? user.email : ''
                },
                theme: {
                    color: '#1C1C1E' // Charcoal editorial design
                },
                modal: {
                    ondismiss: function() {
                        checkoutButton.textContent = 'Proceed To Checkout';
                        checkoutButton.disabled = false;
                        showToast('TRANSACTION CANCELLED');
                    }
                }
            };

            const rzp = new Razorpay(checkoutOptions);
            rzp.open();

        } catch (error) {
            console.error('[Checkout Error]:', error);
            showToast('CHECKOUT TRANSACTION FAILED', 'RETRY');
            checkoutButton.textContent = 'Proceed To Checkout';
            checkoutButton.disabled = false;
        }
    }

    // POST /api/payment/verify signature
    async function verifyCheckoutPayment(rzpResponse, address) {
        try {
            checkoutButton.textContent = 'Verifying Transaction...';
            
            const response = await fetch(`${API_BASE}/payment/verify`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${getToken()}`
                },
                body: JSON.stringify({
                    razorpay_payment_id: rzpResponse.razorpay_payment_id,
                    razorpay_order_id: rzpResponse.razorpay_order_id,
                    razorpay_signature: rzpResponse.razorpay_signature,
                    address: address
                })
            });

            const data = await response.json();

            if (response.ok && data.success) {
                // Verified checkout successfully
                showToast('ORDER PLACED SUCCESSFULLY', 'SUCCESS');
                
                // Clear address fields
                streetInput.value = '';
                cityInput.value = '';
                postalInput.value = '';
                
                // Clear cart locally and refresh stock allocations
                cartItems = [];
                updateCartBadgeTotals();
                renderCartList();
                toggleCart(false);
                
                loadCatalogProducts(); // Reload stock allocations on page catalog cards
            } else {
                throw new Error(data.message || 'Signature mismatch.');
            }
        } catch (error) {
            console.error('[Verification Error]:', error);
            showToast('TRANSACTION SECURE CHECK FAILED', 'REJECTED');
        } finally {
            checkoutButton.textContent = 'Proceed To Checkout';
            checkoutButton.disabled = false;
        }
    }

    checkoutButton.addEventListener('click', executeRazorpayCheckout);

    /* ==========================================================================
       8. Scroll Interactions & Navigation Transformations
       ========================================================================== */
    const scrollThreshold = 50;
    
    function checkHeaderScroll() {
        if (window.scrollY > scrollThreshold) {
            header.classList.add('scrolled');
        } else {
            header.classList.remove('scrolled');
        }
    }
    
    window.addEventListener('scroll', checkHeaderScroll, { passive: true });
    checkHeaderScroll();

    /* ==========================================================================
       9. Mobile Hamburger Overlay Menu
       ========================================================================== */
    function toggleMobileMenu() {
        const isOpened = mobileMenuOverlay.classList.contains('active');
        if (!isOpened) {
            mobileMenuOverlay.classList.add('active');
            header.classList.add('menu-open');
            document.body.style.overflow = 'hidden';
        } else {
            mobileMenuOverlay.classList.remove('active');
            header.classList.remove('menu-open');
            document.body.style.overflow = '';
        }
    }

    mobileMenuToggle.addEventListener('click', toggleMobileMenu);

    mobileLinks.forEach(link => {
        link.addEventListener('click', () => {
            mobileMenuOverlay.classList.remove('active');
            header.classList.remove('menu-open');
            document.body.style.overflow = '';
        });
    });

    /* ==========================================================================
       10. Cart Toggle Triggers
       ========================================================================== */
    cartToggleBtn.addEventListener('click', () => toggleCart(true));
    cartCloseBtn.addEventListener('click', () => toggleCart(false));
    cartDrawerOverlay.addEventListener('click', () => toggleCart(false));
    cartContinueShopping.addEventListener('click', () => toggleCart(false));

    /* ==========================================================================
       11. Newsletter Form validation feedback
       ========================================================================== */
    if (newsletterForm) {
        newsletterForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const emailInput = newsletterForm.querySelector('.newsletter-input');
            const email = emailInput.value.trim();

            if (email) {
                const submitBtn = newsletterForm.querySelector('.newsletter-submit-btn');
                const originalText = submitBtn.textContent;
                
                submitBtn.textContent = 'Enrolling...';
                submitBtn.disabled = true;

                setTimeout(() => {
                    showToast('REGISTRY SUBMISSION INCLUDED', 'WELCOME');
                    emailInput.value = '';
                    submitBtn.textContent = originalText;
                    submitBtn.disabled = false;
                }, 1000);
            }
        });
    }

    /* ==========================================================================
       12. Boot Startup Initializations
       ========================================================================== */
    loadCatalogProducts(); // Load dynamic products
    updateNavbarState();  // Load active session state
    fetchCartServer();     // Sync client cart
});
