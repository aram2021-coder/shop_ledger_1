import React, { useState, useEffect, useRef } from 'react';
import { User } from './types';
import { db } from './services/mockDb';
import { LogOut, LayoutDashboard, ShoppingBag, Users, History, Store, UserCircle, Bell } from 'lucide-react';
import AdminDashboard from './components/AdminDashboard';
import CustomerHome from './components/CustomerHome';
import { ProductManagement } from './components/ProductManagement';
import { AdminOrders } from './components/AdminOrders';
import { CustomerHistory } from './components/CustomerHistory';
import { UserManagement } from './components/UserManagement';

// Simple Router Component
const Router = ({ 
  user, 
  onLogout 
}: { 
  user: User; 
  onLogout: () => void 
}) => {
  const [currentRoute, setCurrentRoute] = useState<string>('dashboard');
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [notification, setNotification] = useState<string | null>(null);
  
  // Ref to store the previous pending count to detect increases
  const previousPendingCount = useRef(0);

  // Subscribe to orders to update the badge count and show notification for Admin
  useEffect(() => {
    if (user.role === 'admin') {
      // Initialize state
      const initialOrders = db.getOrders();
      const initialPending = initialOrders.filter(o => o.status === 'pending').length;
      setPendingOrdersCount(initialPending);
      previousPendingCount.current = initialPending;

      const updateCount = () => {
        const orders = db.getOrders();
        const currentPending = orders.filter(o => o.status === 'pending').length;
        
        // Check if pending orders increased (New Order)
        if (currentPending > previousPendingCount.current) {
            setNotification('داواکارییەکی نوێ گەیشت!');
            // Auto hide after 3 seconds
            setTimeout(() => setNotification(null), 3000);
        }

        previousPendingCount.current = currentPending;
        setPendingOrdersCount(currentPending);
      };
      
      return db.subscribe('orders', updateCount);
    }
  }, [user.role]);

  if (user.role === 'admin') {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        {/* Toast Notification */}
        {notification && (
            <div className="fixed top-4 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white px-6 py-3 rounded-full shadow-lg z-[60] flex items-center gap-3 animate-in slide-in-from-top-4 fade-in duration-300">
                <div className="bg-indigo-500 rounded-full p-1">
                    <Bell size={16} />
                </div>
                <span className="font-bold text-sm">{notification}</span>
            </div>
        )}

        {/* Admin Header */}
        <header className="bg-indigo-900 text-white shadow-md sticky top-0 z-40">
          <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="bg-white/10 p-2 rounded-lg">
                 <Store className="w-5 h-5 text-indigo-200" />
              </div>
              <div>
                <h1 className="text-lg font-bold leading-tight">دەفتەری دوکان</h1>
                <p className="text-indigo-300 text-xs">پەنێڵی ئەدمین</p>
              </div>
            </div>
            <button 
              onClick={onLogout}
              className="p-2 text-indigo-200 hover:text-white hover:bg-white/10 rounded-full transition-colors"
              title="دەرچوون"
            >
              <LogOut size={20} />
            </button>
          </div>
        </header>

        {/* Main Content */}
        <main className="flex-1 overflow-y-auto p-4 pb-24 md:p-6 md:pb-24 max-w-7xl mx-auto w-full">
          {currentRoute === 'dashboard' && <AdminDashboard />}
          {currentRoute === 'products' && <ProductManagement />}
          {currentRoute === 'orders' && <AdminOrders />}
          {currentRoute === 'users' && <UserManagement />}
        </main>

        {/* Bottom Navigation Bar */}
        <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-2 pb-safe shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)] z-50">
          <div className="flex justify-around items-center max-w-7xl mx-auto">
             <BottomNavBtn 
              active={currentRoute === 'dashboard'} 
              onClick={() => setCurrentRoute('dashboard')}
              icon={<LayoutDashboard />} 
              label="سەرەکی" 
            />
             <BottomNavBtn 
              active={currentRoute === 'users'} 
              onClick={() => setCurrentRoute('users')}
              icon={<Users />} 
              label="کڕیارەکان" 
            />
             <BottomNavBtn 
              active={currentRoute === 'orders'} 
              onClick={() => setCurrentRoute('orders')}
              icon={<ShoppingBag />} 
              label="داواکارییەکان"
              badge={pendingOrdersCount > 0 ? pendingOrdersCount : undefined} 
            />
             <BottomNavBtn 
              active={currentRoute === 'products'} 
              onClick={() => setCurrentRoute('products')}
              icon={<Store />} 
              label="بەرهەمەکان" 
            />
          </div>
        </nav>
      </div>
    );
  } else {
    // Customer Layout
    return (
      <div className="min-h-screen flex flex-col">
        <header className="bg-white shadow-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2">
               <Store className="w-6 h-6 text-indigo-600" />
               <h1 className="text-xl font-bold text-gray-900">دەفتەری دوکان</h1>
            </div>
            
            <div className="flex items-center gap-6">
              <button 
                onClick={() => setCurrentRoute('shop')}
                className={`text-sm font-medium ${currentRoute === 'shop' ? 'text-indigo-600' : 'text-gray-500'}`}
              >
                بازاڕ
              </button>
              <button 
                onClick={() => setCurrentRoute('history')}
                className={`text-sm font-medium ${currentRoute === 'history' ? 'text-indigo-600' : 'text-gray-500'}`}
              >
                داواکارییەکانم
              </button>
              <div className="h-6 w-px bg-gray-200"></div>
              <div className="flex items-center gap-3">
                 <div className="text-right hidden sm:block">
                    <p className="text-sm font-medium text-gray-900">{user.name}</p>
                    <p className="text-xs text-red-500 font-semibold">قەرز: {user.current_debt.toLocaleString()} د.ع</p>
                 </div>
                 <button onClick={onLogout} className="text-gray-400 hover:text-gray-600">
                   <LogOut size={20} />
                 </button>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-8">
           {currentRoute === 'shop' && <CustomerHome user={user} />}
           {currentRoute === 'history' && <CustomerHistory user={user} />}
        </main>
      </div>
    );
  }
};

const BottomNavBtn = ({ active, onClick, icon, label, badge }: any) => (
  <button
    onClick={onClick}
    className={`flex-1 flex flex-col items-center justify-center py-3 active:bg-gray-50 transition-colors ${
      active ? 'text-indigo-600' : 'text-gray-400 hover:text-gray-600'
    }`}
  >
    <div className="relative">
      {React.cloneElement(icon, { size: 24, strokeWidth: active ? 2.5 : 2 })}
      {badge && (
        <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-5 w-5 flex items-center justify-center rounded-full border-2 border-white shadow-sm">
          {badge > 99 ? '99+' : badge}
        </span>
      )}
    </div>
    <span className={`text-[10px] font-medium mt-1 ${active ? 'font-bold' : ''}`}>{label}</span>
  </button>
);

const App = () => {
  const [user, setUser] = useState<User | null>(null);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  // Simple Mock Login
  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      const foundUser = db.login(email, password);
      if (foundUser) {
        setUser(foundUser);
      } else {
        alert('ئیمەیڵ یان وشەی نهێنی هەڵەیە');
      }
      setLoading(false);
    }, 500);
  };

  // Listen for user updates (e.g., debt changes)
  useEffect(() => {
    if (!user) return;
    const unsub = db.subscribe('users', () => {
      const updatedUser = db.getUser(user.uid);
      if (updatedUser) setUser(updatedUser);
      // If user was deleted while logged in, log them out
      if (!updatedUser) setUser(null); 
    });
    return unsub;
  }, [user?.uid]);

  if (!user) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-xl shadow-xl w-full max-w-md overflow-hidden">
          <div className="bg-indigo-900 p-8 text-center">
            <Store className="w-16 h-16 text-white mx-auto mb-4" />
            <h1 className="text-3xl font-bold text-white">دەفتەری دوکان</h1>
            <p className="text-indigo-200 mt-2">سیستەمی فرۆشتن و قەرزاری</p>
          </div>
          <div className="p-8">
            <form onSubmit={handleLogin} className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700">ئیمەیڵ</label>
                <input 
                  type="email" 
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50 border p-3 text-left"
                  placeholder="Enter your email"
                  dir="ltr"
                />
              </div>
               <div>
                <label className="block text-sm font-medium text-gray-700">وشەی نهێنی</label>
                <input 
                  type="password" 
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="mt-1 block w-full rounded-md border-gray-300 shadow-sm focus:border-indigo-500 focus:ring-indigo-500 bg-gray-50 border p-3 text-left"
                  placeholder="••••••••"
                  dir="ltr"
                />
              </div>
              <button 
                type="submit" 
                disabled={loading}
                className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
              >
                {loading ? 'چوونەژوورەوە...' : 'چوونەژوورەوە'}
              </button>
            </form>
            <div className="mt-6 text-xs text-gray-500 text-center bg-gray-50 p-4 rounded">
              <p className="font-semibold mb-2">زانیاری تاقیکردنەوە (PW: 123):</p>
              <div className="grid grid-cols-2 gap-2" dir="ltr">
                <button onClick={() => { setEmail('admin@shop.com'); setPassword('123'); }} className="text-indigo-600 hover:underline">admin@shop.com</button>
                <button onClick={() => { setEmail('ahmed@test.com'); setPassword('123'); }} className="text-indigo-600 hover:underline">ahmed@test.com</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <Router user={user} onLogout={() => setUser(null)} />;
};

export default App;