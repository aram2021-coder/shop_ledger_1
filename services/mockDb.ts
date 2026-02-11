import { Order, Product, User, OrderStatus } from '../types';

// Initial Data
const INITIAL_PRODUCTS: Product[] = [
  { id: '1', name: 'شیر', price: 2500, isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1563636619-e9143da7973b?auto=format&fit=crop&w=500&q=60' },
  { id: '2', name: 'نان', price: 1000, isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1598373182133-52452f7691ef?auto=format&fit=crop&w=500&q=60' },
  { id: '3', name: 'هێلکە (تەبەق)', price: 4000, isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1582722872445-44dc5f7e3c8f?auto=format&fit=crop&w=500&q=60' },
  { id: '4', name: 'قاوە', price: 6000, isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=500&q=60' },
  { id: '5', name: 'برنج (١ کیلۆ)', price: 2000, isAvailable: true, imageUrl: 'https://images.unsplash.com/photo-1586201375761-83865001e31c?auto=format&fit=crop&w=500&q=60' },
];

const INITIAL_USERS: User[] = [
  { uid: 'admin1', name: 'خاوەن دوکان', email: 'admin@shop.com', password: '123', role: 'admin', current_debt: 0 },
  { uid: 'cust1', name: 'ئەحمەد محەمەد', email: 'ahmed@test.com', password: '123', role: 'customer', current_debt: 15000, phone: '0770 123 4567' },
  { uid: 'cust2', name: 'سارا عەلی', email: 'sara@test.com', password: '123', role: 'customer', current_debt: 0, phone: '0750 987 6543' },
];

class MockDatabase {
  private users: User[];
  private products: Product[];
  private orders: Order[];
  private settings: { pricesToday: boolean; lastResetDate: string };
  private listeners: Map<string, Function[]> = new Map();

  constructor() {
    // Load from local storage or init
    const storedUsers = localStorage.getItem('shopledger_users');
    const storedProducts = localStorage.getItem('shopledger_products');
    const storedOrders = localStorage.getItem('shopledger_orders');
    const storedSettings = localStorage.getItem('shopledger_settings');

    this.users = storedUsers ? JSON.parse(storedUsers) : INITIAL_USERS;
    this.products = storedProducts ? JSON.parse(storedProducts) : INITIAL_PRODUCTS;
    this.orders = storedOrders ? JSON.parse(storedOrders) : [];
    
    // Settings Logic
    const todayStr = new Date().toDateString();
    let currentSettings = storedSettings ? JSON.parse(storedSettings) : { pricesToday: false, lastResetDate: todayStr };

    // Reset to "Yesterday" (false) if the date has changed
    if (currentSettings.lastResetDate !== todayStr) {
        currentSettings = { pricesToday: false, lastResetDate: todayStr };
    }
    this.settings = currentSettings;
  }

  private persist() {
    localStorage.setItem('shopledger_users', JSON.stringify(this.users));
    localStorage.setItem('shopledger_products', JSON.stringify(this.products));
    localStorage.setItem('shopledger_orders', JSON.stringify(this.orders));
    this.notifyListeners();
  }

  private persistSettings() {
      localStorage.setItem('shopledger_settings', JSON.stringify(this.settings));
      this.notifyListeners();
  }

  private notifyListeners() {
    this.listeners.forEach((callbacks, key) => {
      callbacks.forEach(cb => cb());
    });
  }

  public subscribe(key: string, callback: Function) {
    if (!this.listeners.has(key)) {
      this.listeners.set(key, []);
    }
    this.listeners.get(key)?.push(callback);
    return () => {
      const cbs = this.listeners.get(key) || [];
      this.listeners.set(key, cbs.filter(c => c !== callback));
    };
  }

  // Helper to recalculate pending order prices based on current product prices
  private refreshPendingOrders(specificProductId?: string) {
      let updatesMade = false;
      
      this.orders.forEach((order, index) => {
          if (order.status === 'pending') {
              let orderChanged = false;
              
              const newItems = order.items.map(item => {
                  // Optimization: only check if we are updating all, or if this item matches the changed product
                  if (!specificProductId || item.productId === specificProductId) {
                      const currentProduct = this.products.find(p => p.id === item.productId);
                      // If product exists and price is different from order item price
                      if (currentProduct && currentProduct.price !== item.price) {
                          orderChanged = true;
                          updatesMade = true;
                          return { ...item, price: currentProduct.price };
                      }
                  }
                  return item;
              });

              if (orderChanged) {
                  const newTotal = newItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
                  this.orders[index] = { ...order, items: newItems, totalPrice: newTotal };
              }
          }
      });

      if (updatesMade) {
          this.persist();
      }
  }

  // --- Settings ---
  getPriceStatus(): boolean {
      const todayStr = new Date().toDateString();
      // Double check date on access to handle runtime day changes
      if (this.settings.lastResetDate !== todayStr) {
          this.settings = { pricesToday: false, lastResetDate: todayStr };
          this.persistSettings();
      }
      return this.settings.pricesToday;
  }

  setPriceStatus(isToday: boolean): number {
      this.settings.pricesToday = isToday;
      this.settings.lastResetDate = new Date().toDateString();
      this.persistSettings();

      // 1. If switching to Today, ensure all pending orders use Today's prices
      if (isToday) {
          this.refreshPendingOrders();
      }

      let processedCount = 0;

      // 2. If switched to Today (True), process pending DEBTS for accepted orders that haven't been added yet
      if (isToday) {
          this.orders.forEach(order => {
              if (order.status === 'accepted' && !order.debtAdded && !order.isPaid) {
                  const userIndex = this.users.findIndex(u => u.uid === order.customerId);
                  if (userIndex !== -1) {
                      this.users[userIndex].current_debt += order.totalPrice;
                      order.debtAdded = true;
                      processedCount++;
                  }
              }
          });

          if (processedCount > 0) {
              this.persist();
          }
      }

      return processedCount;
  }

  // --- Products ---
  getProducts(): Product[] {
    return [...this.products];
  }

  addProduct(product: Omit<Product, 'id'>) {
    const newProduct = { ...product, id: Math.random().toString(36).substr(2, 9) };
    this.products.push(newProduct);
    this.persist();
  }

  updateProduct(id: string, data: Partial<Product>) {
    this.products = this.products.map(p => p.id === id ? { ...p, ...data } : p);
    
    // If the price changed, immediately update any PENDING orders containing this product
    if (data.price) {
        this.refreshPendingOrders(id);
    } else {
        // If price didn't change (e.g. name update), we still need to save products
        this.persist();
    }
  }

  deleteProduct(id: string) {
    this.products = this.products.filter(p => p.id !== id);
    this.persist();
  }

  // --- Orders ---
  getOrders(): Order[] {
    return [...this.orders].sort((a, b) => b.timestamp - a.timestamp);
  }

  placeOrder(order: Omit<Order, 'id' | 'timestamp' | 'status' | 'debtAdded'>) {
    const newOrder: Order = {
      ...order,
      id: Math.random().toString(36).substr(2, 9),
      timestamp: Date.now(),
      status: 'pending',
      debtAdded: false
    };
    this.orders.unshift(newOrder); // Add to top
    this.persist();
  }

  updateOrderStatus(orderId: string, status: OrderStatus) {
    const orderIndex = this.orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) return;

    const order = this.orders[orderIndex];
    let updatedOrder = { ...order, status };

    // Check debt logic
    if (status === 'accepted') {
        // If prices are "Today" (confirmed), add debt immediately
        if (this.settings.pricesToday && !order.debtAdded) {
            const userIndex = this.users.findIndex(u => u.uid === order.customerId);
            if (userIndex !== -1) {
                this.users[userIndex].current_debt += order.totalPrice;
                updatedOrder.debtAdded = true;
            }
        }
        // If prices are "Yesterday" (not confirmed), do NOT add debt. 
        // It will be added when toggle is switched to Today.
    }

    this.orders[orderIndex] = updatedOrder;
    this.persist();
  }

  toggleOrderPaymentStatus(orderId: string) {
    const orderIndex = this.orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) return;

    const order = this.orders[orderIndex];
    if (order.status !== 'accepted') return;

    const newIsPaid = !order.isPaid;
    const userIndex = this.users.findIndex(u => u.uid === order.customerId);

    if (userIndex !== -1 && order.debtAdded) {
        // If it was already in the debt, we adjust the debt
        if (newIsPaid) {
            this.users[userIndex].current_debt -= order.totalPrice;
        } else {
            this.users[userIndex].current_debt += order.totalPrice;
        }
    }

    this.orders[orderIndex] = { ...order, isPaid: newIsPaid };
    this.persist();
  }

  // Update a specific item within an order and adjust debt accordingly
  updateOrderItem(orderId: string, itemIndex: number, newPrice: number, newQuantity: number) {
    const orderIndex = this.orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) return;

    const order = this.orders[orderIndex];
    // Create deep copy of items to avoid reference issues
    const newItems = order.items.map(i => ({...i}));
    const itemToUpdate = newItems[itemIndex];
    
    const oldItemTotal = itemToUpdate.price * itemToUpdate.quantity;
    const newItemTotal = newPrice * newQuantity;
    const diff = newItemTotal - oldItemTotal;

    itemToUpdate.price = newPrice;
    itemToUpdate.quantity = newQuantity;

    const newOrderTotal = order.totalPrice + diff;

    this.orders[orderIndex] = {
        ...order,
        items: newItems,
        totalPrice: newOrderTotal
    };

    if (order.status === 'accepted' && order.debtAdded) {
        const userIndex = this.users.findIndex(u => u.uid === order.customerId);
        if (userIndex !== -1) {
            this.users[userIndex].current_debt += diff;
        }
    }
    this.persist();
  }

  // --- Users ---
  getUsers(): User[] {
    return [...this.users];
  }

  getUser(uid: string): User | undefined {
    return this.users.find(u => u.uid === uid);
  }

  login(email: string, password?: string): User | undefined {
    return this.users.find(u => u.email === email && u.password === password);
  }

  addUser(name: string, email: string, password: string, phone?: string): void {
      const newUser: User = {
          uid: Math.random().toString(36).substr(2, 9),
          name,
          email,
          password,
          phone,
          role: 'customer',
          current_debt: 0
      };
      this.users.push(newUser);
      this.persist();
  }

  updateUser(uid: string, data: Partial<User>) {
      this.users = this.users.map(u => u.uid === uid ? { ...u, ...data } : u);
      this.persist();
  }

  deleteUser(uid: string): void {
      this.users = this.users.filter(u => u.uid !== uid);
      this.persist();
  }

  // --- Debt Management ---
  recordPayment(uid: string, amount: number) {
    const userIndex = this.users.findIndex(u => u.uid === uid);
    if (userIndex !== -1) {
      // Ensure we don't go below zero (optional, depending on business logic, but safe for now)
      const currentDebt = this.users[userIndex].current_debt;
      this.users[userIndex].current_debt = Math.max(0, currentDebt - amount);
      this.persist();
    }
  }
}

export const db = new MockDatabase();