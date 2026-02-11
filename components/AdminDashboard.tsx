import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../services/mockDb';
import { User, Order } from '../types';
import { DollarSign, Users, TrendingUp, X, CreditCard, Calendar, ChevronRight, ChevronDown, ChevronUp, Clock, ChevronLeft, Phone, Edit2, Check } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Label } from 'recharts';

const AdminDashboard = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  
  // State for Customer Profile Modal
  const [selectedUserId, setSelectedUserId] = useState<string | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [expandedOrderId, setExpandedOrderId] = useState<string | null>(null);

  // State for Item Editing
  const [editingItem, setEditingItem] = useState<{orderId: string, itemIndex: number} | null>(null);
  const [editItemValues, setEditItemValues] = useState({ price: 0, quantity: 0 });

  // State for Daily Sales Modal
  const [selectedDay, setSelectedDay] = useState<{ name: string, index: number } | null>(null);

  useEffect(() => {
    // Initial fetch
    setUsers(db.getUsers());
    setOrders(db.getOrders());

    // Subscribe to changes
    const unsubUsers = db.subscribe('users', () => setUsers(db.getUsers()));
    const unsubOrders = db.subscribe('orders', () => setOrders(db.getOrders()));

    return () => {
      unsubUsers();
      unsubOrders();
    };
  }, []);

  const stats = useMemo(() => {
    const totalDebt = users.reduce((sum, u) => sum + (u.current_debt || 0), 0);
    
    // Weekly Sales Logic
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    const weeklyOrders = orders.filter(o => o.status === 'accepted' && o.timestamp > oneWeekAgo);
    const weeklySales = weeklyOrders.reduce((sum, o) => sum + o.totalPrice, 0);

    return { totalDebt, weeklySales, activeCustomers: users.filter(u => u.role === 'customer').length };
  }, [users, orders]);

  // Chart Data Preparation
  const chartData = useMemo(() => {
    const days = ['یەکشەممە', 'دووشەممە', 'سێشەممە', 'چوارشەممە', 'پێنجشەممە', 'هەینی', 'شەممە'];
    const data = days.map((day, index) => ({ name: day, sales: 0, count: 0, index })); 
    
    orders.forEach(order => {
      if (order.status === 'accepted') {
        const d = new Date(order.timestamp);
        // Only count if within last week for simplicity of this view
        if (Date.now() - order.timestamp < 7 * 24 * 60 * 60 * 1000) {
            data[d.getDay()].sales += order.totalPrice;
            data[d.getDay()].count += 1;
        }
      }
    });
    return data;
  }, [orders]);

  // Filter orders for the selected day from the chart
  const selectedDayOrders = useMemo(() => {
    if (!selectedDay) return [];
    const oneWeekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
    return orders.filter(o => {
        const d = new Date(o.timestamp);
        return o.status === 'accepted' && 
               o.timestamp > oneWeekAgo && 
               d.getDay() === selectedDay.index;
    }).sort((a, b) => b.timestamp - a.timestamp);
  }, [orders, selectedDay]);

  // Derived state for the customer profile modal
  const selectedUser = useMemo(() => 
    users.find(u => u.uid === selectedUserId), 
  [users, selectedUserId]);

  const selectedUserOrders = useMemo(() => 
    orders.filter(o => o.customerId === selectedUserId && o.status === 'accepted'), 
  [orders, selectedUserId]);

  const handleOpenProfile = (uid: string) => {
    const user = users.find(u => u.uid === uid);
    if (user) {
        setPaymentAmount(user.current_debt.toString());
        setSelectedUserId(uid);
        setExpandedOrderId(null); // Reset expanded state
        setEditingItem(null);
    }
  };

  const handlePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserId || !paymentAmount) return;
    
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
        alert("تکایە بڕێکی دروست داخڵ بکە");
        return;
    }

    db.recordPayment(selectedUserId, amount);
    // Note: We don't close the modal, allowing admin to see updated debt immediately
    setPaymentAmount(''); 
    alert('وەرگرتنی پارە تۆمارکرا!');
  };

  const toggleOrderDetails = (orderId: string) => {
    if (expandedOrderId === orderId) {
        setExpandedOrderId(null);
    } else {
        setExpandedOrderId(orderId);
    }
    // Cancel any active edit when toggling
    setEditingItem(null);
  };

  const handleStartEditItem = (orderId: string, index: number, item: any) => {
    setEditingItem({ orderId, itemIndex: index });
    setEditItemValues({ price: item.price, quantity: item.quantity });
  };

  const handleSaveItem = (orderId: string, index: number) => {
    db.updateOrderItem(orderId, index, editItemValues.price, editItemValues.quantity);
    setEditingItem(null);
  };

  const handleCancelEditItem = () => {
    setEditingItem(null);
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-800">تێڕوانینی گشتی</h2>
      
      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">فرۆشی هەفتانە</p>
              <p className="text-2xl font-bold text-gray-900" dir="ltr">{stats.weeklySales.toLocaleString()} <span className="text-sm">د.ع</span></p>
            </div>
            <div className="p-3 bg-green-100 text-green-600 rounded-full">
              <TrendingUp size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">کۆی گشتی قەرز</p>
              <p className="text-2xl font-bold text-red-600" dir="ltr">{stats.totalDebt.toLocaleString()} <span className="text-sm">د.ع</span></p>
            </div>
            <div className="p-3 bg-red-100 text-red-600 rounded-full">
              <DollarSign size={24} />
            </div>
          </div>
        </div>

        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">کڕیارە چالاکەکان</p>
              <p className="text-2xl font-bold text-gray-900">{stats.activeCustomers}</p>
            </div>
            <div className="p-3 bg-blue-100 text-blue-600 rounded-full">
              <Users size={24} />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-800 mb-4">ئاماری داواکارییەکان</h3>
            <div className="h-64" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} />
                        <XAxis dataKey="name" axisLine={false} tickLine={false} tick={false} height={50}>
                             <Label value="ڕۆژانی هەفتە" position="insideBottom" offset={10} style={{ fill: '#6b7280', fontSize: '14px', fontWeight: 'bold' }} />
                        </XAxis>
                        <YAxis 
                            orientation="left" 
                            axisLine={false} 
                            tickLine={false} 
                            allowDecimals={false}
                        />
                        <Tooltip 
                            cursor={{ fill: '#f3f4f6' }}
                            content={({ active, payload, label }) => {
                                if (active && payload && payload.length) {
                                    const data = payload[0].payload;
                                    return (
                                        <div className="bg-white p-3 rounded-lg shadow-lg border border-gray-100 text-right" dir="rtl">
                                            <p className="font-bold text-gray-800 mb-1">{data.name}</p>
                                            <p className="text-indigo-600 font-bold text-lg">{data.sales.toLocaleString()} <span className="text-xs">د.ع</span></p>
                                            <p className="text-xs text-gray-400 mt-1">{data.count} داواکاری</p>
                                        </div>
                                    );
                                }
                                return null;
                            }}
                        />
                        <Bar 
                          dataKey="count" 
                          fill="#4f46e5" 
                          radius={[4, 4, 0, 0]} 
                          cursor="pointer"
                          onClick={(data: any) => setSelectedDay({ name: data.name, index: data.index })}
                        />
                    </BarChart>
                </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-400 text-center mt-2">کرتە لە ستوونەکان بکە بۆ بینینی داواکارییەکانی ئەو ڕۆژە</p>
        </div>

        {/* Debt Ledger */}
        <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
            <h3 className="text-lg font-bold text-gray-800 mb-4">قەرزی کڕیارەکان</h3>
            <div className="overflow-y-auto flex-1 space-y-3 pr-2 pl-2">
                {users.filter(u => u.role === 'customer').map(customer => (
                    <button 
                        key={customer.uid} 
                        onClick={() => handleOpenProfile(customer.uid)}
                        className="w-full flex items-center justify-between p-3 bg-gray-50 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-lg transition-all group"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-lg">
                                {customer.name.charAt(0)}
                            </div>
                            <div className="text-right">
                                <p className="text-sm font-bold text-gray-900 group-hover:text-indigo-700">{customer.name}</p>
                                <p className="text-xs text-gray-500">{customer.email}</p>
                            </div>
                        </div>
                        <div className="flex items-center gap-3">
                            <span className={`font-bold ${customer.current_debt > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {customer.current_debt.toLocaleString()} د.ع
                            </span>
                            <ChevronLeft size={18} className="text-gray-400 group-hover:text-indigo-500" />
                        </div>
                    </button>
                ))}
            </div>
            <p className="text-xs text-gray-400 mt-4 text-center">کرتە لە کڕیار بکە بۆ بەڕێوەبردنی قەرز</p>
        </div>
      </div>

      {/* Customer Profile Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col animate-in zoom-in-95 duration-200">
                {/* Header */}
                <div className="bg-indigo-900 p-6 text-white flex justify-between items-start">
                    <div className="flex items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-white/10 flex items-center justify-center text-3xl font-bold">
                            {selectedUser.name.charAt(0)}
                        </div>
                        <div>
                            <h2 className="text-2xl font-bold">{selectedUser.name}</h2>
                            <p className="text-indigo-200">{selectedUser.email}</p>
                            {selectedUser.phone && (
                                <p className="text-indigo-300 text-sm mt-1 flex items-center gap-1">
                                    <Phone size={14} /> 
                                    <span dir="ltr">{selectedUser.phone}</span>
                                </p>
                            )}
                        </div>
                    </div>
                    <button onClick={() => setSelectedUserId(null)} className="text-indigo-200 hover:text-white p-1 rounded-full hover:bg-white/10">
                        <X size={24} />
                    </button>
                </div>

                <div className="flex-1 overflow-y-auto p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        
                        {/* Left Column: Debt Status & Payment */}
                        <div className="space-y-6">
                            <div className="bg-white p-8 rounded-2xl shadow-[0_0_15px_rgba(0,0,0,0.05)] border border-red-50 text-center flex flex-col justify-center items-center h-48">
                                <p className="text-red-500 font-medium mb-2 uppercase tracking-wide text-xs">قەرزی ئێستا</p>
                                <p className="text-4xl font-extrabold text-red-600" dir="ltr">{selectedUser.current_debt.toLocaleString()} <span className="text-2xl">د.ع</span></p>
                            </div>

                            <div className="bg-gray-50 p-6 rounded-xl border border-gray-100">
                                <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                    <CreditCard size={18} /> وەرگرتنی پارە
                                </h3>
                                <form onSubmit={handlePayment} className="space-y-3">
                                    <div>
                                        <label className="text-xs font-semibold text-gray-500 uppercase">بڕ (دینار)</label>
                                        <input 
                                            type="number" 
                                            step="250"
                                            value={paymentAmount}
                                            onChange={(e) => setPaymentAmount(e.target.value)}
                                            className="w-full mt-1 p-2 border rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
                                            placeholder="0"
                                            max={selectedUser.current_debt}
                                        />
                                    </div>
                                    <button 
                                        type="submit"
                                        disabled={parseFloat(paymentAmount) <= 0}
                                        className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-2 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                                    >
                                        وەرگرتنی پارە
                                    </button>
                                    <p className="text-xs text-gray-400 text-center">ئەمە لە باڵانسی قەرزی کڕیار کەم دەکاتەوە.</p>
                                </form>
                            </div>
                        </div>

                        {/* Right Column: Order History */}
                        <div className="flex flex-col h-full">
                             <h3 className="font-bold text-gray-800 mb-4 flex items-center gap-2">
                                <Calendar size={18} /> مێژووی قەرز (داواکارییەکان)
                            </h3>
                            <div className="space-y-3 overflow-y-auto flex-1 pr-1 pl-2 max-h-[400px]">
                                {selectedUserOrders.length === 0 ? (
                                    <p className="text-gray-400 text-sm italic">هیچ داواکارییەکی پەسەندکراو نییە.</p>
                                ) : (
                                    selectedUserOrders.map(order => (
                                        <div key={order.id} className="border border-gray-100 rounded-lg overflow-hidden shadow-sm">
                                            <button 
                                                onClick={() => toggleOrderDetails(order.id)}
                                                className="w-full bg-white p-3 flex justify-between items-center hover:bg-gray-50 transition-colors text-right"
                                            >
                                                <div>
                                                    <p className="text-xs text-gray-500 font-medium">
                                                        {new Date(order.timestamp).toLocaleDateString()}
                                                    </p>
                                                    <p className="text-xs text-gray-400">
                                                        {new Date(order.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                                    </p>
                                                    <div className="text-xs text-gray-600 mt-1 flex items-center gap-1">
                                                        {order.items.length} بەرهەم
                                                        {expandedOrderId === order.id ? <ChevronUp size={12}/> : <ChevronDown size={12}/>}
                                                    </div>
                                                </div>
                                                <div className="text-left flex flex-col items-end">
                                                    <span className="block font-bold text-indigo-900">{order.totalPrice.toLocaleString()} د.ع</span>
                                                    <div className="flex gap-1 mt-1">
                                                        <button 
                                                            onClick={(e) => {
                                                                e.stopPropagation();
                                                                db.toggleOrderPaymentStatus(order.id);
                                                            }}
                                                            className={`px-2 py-0.5 rounded text-[10px] font-bold border transition-colors flex items-center gap-1 ${
                                                                order.isPaid 
                                                                ? 'bg-green-100 text-green-700 border-green-200 hover:bg-green-200' 
                                                                : 'bg-white text-gray-400 border-gray-200 hover:bg-gray-50'
                                                            }`}
                                                        >
                                                            {order.isPaid ? <Check size={10} /> : null}
                                                            {order.isPaid ? 'دراوە' : 'نەدراوە'}
                                                        </button>
                                                        {!order.isPaid && order.debtAdded && (
                                                            <span className="text-[10px] bg-red-50 text-red-600 px-1.5 py-0.5 rounded border border-red-100">
                                                                قەرز
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </button>
                                            
                                            {/* Expanded Details */}
                                            {expandedOrderId === order.id && (
                                                <div className="bg-gray-50 p-3 text-sm border-t border-gray-100 animate-in slide-in-from-top-2 cursor-default" onClick={(e) => e.stopPropagation()}>
                                                    <p className="font-semibold text-gray-500 text-xs mb-2 uppercase">پوختەی داواکاری (دەستکاری بەردەستە)</p>
                                                    <ul className="space-y-2">
                                                        {order.items.map((item, idx) => (
                                                            <li key={idx} className="flex justify-between items-center text-gray-700 text-xs border-b border-gray-200 last:border-0 py-2">
                                                                {editingItem?.orderId === order.id && editingItem?.itemIndex === idx ? (
                                                                     <div className="flex items-center gap-2 w-full animate-in fade-in">
                                                                        <input 
                                                                            type="number" 
                                                                            value={editItemValues.quantity}
                                                                            onChange={(e) => setEditItemValues({...editItemValues, quantity: parseInt(e.target.value) || 0})}
                                                                            className="w-12 border border-indigo-300 rounded p-1 text-center focus:ring-1 focus:ring-indigo-500 bg-gray-100 text-black"
                                                                            min="0"
                                                                        />
                                                                        <span className="text-gray-400">x</span>
                                                                        <span className="text-gray-900 font-medium flex-1 truncate px-1">{item.name}</span>
                                                                        <input 
                                                                            type="number" 
                                                                            value={editItemValues.price}
                                                                            onChange={(e) => setEditItemValues({...editItemValues, price: parseFloat(e.target.value) || 0})}
                                                                            className="w-20 border border-indigo-300 rounded p-1 focus:ring-1 focus:ring-indigo-500 bg-gray-100 text-black"
                                                                            step="250"
                                                                        />
                                                                        <button onClick={() => handleSaveItem(order.id, idx)} className="bg-green-100 text-green-700 p-1.5 rounded hover:bg-green-200 transition-colors">
                                                                            <Check size={14} />
                                                                        </button>
                                                                        <button onClick={handleCancelEditItem} className="bg-red-100 text-red-700 p-1.5 rounded hover:bg-red-200 transition-colors">
                                                                            <X size={14} />
                                                                        </button>
                                                                    </div>
                                                                ) : (
                                                                    <>
                                                                        <div className="flex items-center gap-1">
                                                                            <span className="font-bold">{item.quantity}x</span> 
                                                                            <span>{item.name}</span>
                                                                        </div>
                                                                        <div className="flex items-center gap-3">
                                                                            <span className="text-gray-500">{(item.price * item.quantity).toLocaleString()} د.ع</span>
                                                                            <button 
                                                                                onClick={(e) => { e.stopPropagation(); handleStartEditItem(order.id, idx, item); }}
                                                                                className="text-gray-400 hover:text-indigo-600 p-1 rounded hover:bg-indigo-50 transition-colors"
                                                                                title="دەستکاری"
                                                                            >
                                                                                <Edit2 size={14} />
                                                                            </button>
                                                                        </div>
                                                                    </>
                                                                )}
                                                            </li>
                                                        ))}
                                                    </ul>
                                                </div>
                                            )}
                                        </div>
                                    ))
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
      )}

      {/* Daily Sales Modal */}
      {selectedDay && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <div className="bg-white rounded-xl shadow-xl w-full max-w-lg max-h-[80vh] flex flex-col animate-in zoom-in-95">
                <div className="flex justify-between items-center p-4 border-b">
                    <h3 className="text-lg font-bold text-gray-800">داواکارییەکانی {selectedDay.name}</h3>
                    <button onClick={() => setSelectedDay(null)} className="text-gray-400 hover:text-gray-600">
                        <X size={20} />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {selectedDayOrders.length === 0 ? (
                        <div className="text-center py-8 text-gray-500">
                            <Clock className="w-10 h-10 mx-auto mb-2 opacity-50" />
                            <p>هیچ فرۆشێک تۆمار نەکراوە بۆ ئەم ڕۆژە.</p>
                        </div>
                    ) : (
                        selectedDayOrders.map(order => (
                            <div key={order.id} className="border border-gray-100 p-4 rounded-lg bg-gray-50">
                                <div className="flex justify-between items-start mb-2">
                                    <div>
                                        <p className="font-bold text-gray-900">{order.customerName}</p>
                                        <p className="text-xs text-gray-500">{new Date(order.timestamp).toLocaleTimeString()}</p>
                                    </div>
                                    <span className="font-bold text-indigo-600">{order.totalPrice.toLocaleString()} د.ع</span>
                                </div>
                                <div className="text-sm text-gray-600">
                                    {order.items.map((item, idx) => (
                                        <span key={idx} className="block">
                                            {item.quantity}x {item.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))
                    )}
                </div>
                <div className="p-4 bg-gray-50 border-t rounded-b-xl">
                    <div className="flex justify-between font-bold text-gray-800">
                        <span>کۆی گشتی</span>
                        <span>{selectedDayOrders.reduce((acc, curr) => acc + curr.totalPrice, 0).toLocaleString()} د.ع</span>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
};

export default AdminDashboard;