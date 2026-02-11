export type UserRole = 'admin' | 'customer';

export interface User {
  uid: string;
  name: string;
  email: string;
  password?: string;
  role: UserRole;
  current_debt: number;
  phone?: string; // Added phone field
}

export interface Product {
  id: string;
  name: string;
  price: number;
  isAvailable: boolean;
  imageUrl?: string;
}

export interface CartItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
}

export type OrderStatus = 'pending' | 'accepted' | 'rejected';

export interface Order {
  id: string;
  customerId: string;
  customerName: string;
  items: CartItem[];
  totalPrice: number;
  status: OrderStatus;
  timestamp: number;
  debtAdded?: boolean;
  isPaid?: boolean;
}