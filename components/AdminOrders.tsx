import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../services/mockDb';
import { Order } from '../types';
import { Check, X, Clock, ShoppingBag, Calendar as CalendarIcon, Filter } from 'lucide-react';

interface OrderCardProps {
  order: Order;
  onAction: (id: string, status: 'accepted' | 'rejected') => void;
}

export const AdminOrders = () => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [dateRange, setDateRange] = useState<{ start: string; end: string }>({ start: '', end: '' });

  useEffect(() => {
    setOrders(db.getOrders());
    const unsub = db.subscribe('orders', () => setOrders(db.getOrders()));
    return unsub;
  }, []);

  const handleStatusUpdate = (orderId: string, status: 'accepted' | 'rejected') => {
    db.updateOrderStatus(orderId, status);
  };

  const pendingOrders = orders.filter(o => o.status === 'pending');
  const pastOrders = orders.filter(o => o.status !== 'pending');

  // Filter past orders based on date range
  const filteredPastOrders = useMemo(() => {
    return pastOrders.filter(o => {
      if (!dateRange.start && !dateRange.end) return true;
      
      const orderDate = new Date(o.timestamp);
      orderDate.setHours(0, 0, 0, 0);

      const start = dateRange.start ? new Date(dateRange.start) : null;
      if (start) start.setHours(0, 0, 0, 0);

      const end = dateRange.end ? new Date(dateRange.end) : null;
      if (end) end.setHours(0, 0, 0, 0);

      if (start && orderDate < start) return false;
      if (end && orderDate > end) return false;

      return true;
    });
  }, [pastOrders, dateRange]);

  // Group orders by date string
  const groupedOrders = useMemo(() => {
    const groups: Record<string, Order[]> = {};
    
    filteredPastOrders.forEach(order => {
        // Create a date key (e.g., 2024/2/20)
        const dateKey = new Date(order.timestamp).toLocaleDateString('en-GB'); 
        if (!groups[dateKey]) {
            groups[dateKey] = [];
        }
        groups[dateKey].push(order);
    });

    return groups;
  }, [filteredPastOrders]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-gray-800">بەڕێوەبردنی داواکارییەکان</h2>
        
        {/* Date Range Picker */}
        <div className="flex items-center gap-2 bg-white p-2 rounded-lg border border-gray-200 shadow-sm text-sm">
            <Filter size={16} className="text-gray-400" />
            <input 
                type="date" 
                value={dateRange.start}
                onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
                className="bg-transparent focus:outline-none text-gray-600"
            />
            <span className="text-gray-400">-</span>
            <input 
                type="date" 
                value={dateRange.end}
                onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
                className="bg-transparent focus:outline-none text-gray-600"
            />
            {(dateRange.start || dateRange.end) && (
                <button 
                    onClick={() => setDateRange({start: '', end: ''})}
                    className="text-red-500 hover:bg-red-50 p-1 rounded"
                    title="سڕینەوەی فیلتەر"
                >
                    <X size={14} />
                </button>
            )}
        </div>
      </div>

      {/* Pending Orders Section */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-700 flex items-center gap-2">
            <Clock className="w-5 h-5" /> داواکارییە هەڵواسراوەکان
        </h3>
        
        {pendingOrders.length === 0 ? (
            <div className="bg-white p-8 text-center rounded-xl border border-dashed border-gray-300">
                <p className="text-gray-500">هیچ داواکارییەکی نوێ نییە.</p>
            </div>
        ) : (
            pendingOrders.map(order => (
                <OrderCard key={order.id} order={order} onAction={handleStatusUpdate} />
            ))
        )}
      </div>

      {/* Past Orders Section (Grouped by Date) */}
      <div className="pt-8">
        <h3 className="text-lg font-semibold text-gray-700 mb-4 flex items-center gap-2">
            <ShoppingBag className="w-5 h-5" /> داواکارییە کۆنەکان
        </h3>
        
        {Object.entries(groupedOrders).length === 0 ? (
             <div className="text-center py-8 text-gray-400 italic">هیچ داواکارییەک نییە لەم بەروارەدا.</div>
        ) : (
            Object.entries(groupedOrders).map(([date, dayOrders]) => (
                <div key={date} className="mb-8">
                    {/* Date Header Separator */}
                    <div className="flex items-center gap-4 my-6 opacity-70">
                        <div className="h-0.5 bg-gray-300 border-t-2 border-dashed flex-1"></div>
                        <span className="text-gray-600 font-bold dir-ltr bg-gray-50 px-3 py-1 rounded-full text-sm border border-gray-200">
                            {date}
                        </span>
                        <div className="h-0.5 bg-gray-300 border-t-2 border-dashed flex-1"></div>
                    </div>

                    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
                        {(dayOrders as Order[]).map(order => (
                            <div key={order.id} className={`p-4 border-b border-gray-100 last:border-0 flex justify-between items-center transition-colors ${
                                order.status === 'accepted' ? 'bg-green-50/50 hover:bg-green-100/50' : 
                                order.status === 'rejected' ? 'bg-red-50/50 hover:bg-red-100/50' : 
                                'hover:bg-gray-50'
                            }`}>
                                <div>
                                    <p className="font-bold text-gray-800">{order.customerName}</p>
                                    {/* Show Time Only */}
                                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-1">
                                        <Clock size={12} />
                                        {new Date(order.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                    </p>
                                    <p className="text-xs text-gray-500 mt-0.5">{order.items.length} بەرهەم</p>
                                </div>
                                <div className="text-left">
                                    <p className="font-bold text-indigo-900">{order.totalPrice.toLocaleString()} د.ع</p>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full inline-block mt-1 ${
                                        order.status === 'accepted' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                                    }`}>
                                        {order.status === 'accepted' ? 'پەسەندکراو' : 'ڕەتکراوە'}
                                    </span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ))
        )}
      </div>
    </div>
  );
};

const OrderCard: React.FC<OrderCardProps> = ({ order, onAction }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 transition-all hover:shadow-md">
    <div className="flex justify-between items-start mb-4">
        <div>
            <h4 className="font-bold text-lg text-gray-900">{order.customerName}</h4>
            <p className="text-sm text-gray-500">{new Date(order.timestamp).toLocaleString()}</p>
        </div>
        <span className="font-bold text-xl text-indigo-600">{order.totalPrice.toLocaleString()} د.ع</span>
    </div>
    
    <div className="bg-gray-50 rounded-lg p-3 mb-4 space-y-1">
        {order.items.map((item, idx) => (
            <div key={idx} className="flex justify-between text-sm">
                <span className="text-gray-700">{item.quantity}x {item.name}</span>
                <span className="text-gray-500">{(item.price * item.quantity).toLocaleString()} د.ع</span>
            </div>
        ))}
    </div>

    <div className="flex gap-3">
        <button 
            type="button"
            onClick={() => onAction(order.id, 'accepted')}
            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-2 rounded-lg font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
            <Check size={18} /> پەسەندکردن
        </button>
        <button 
            type="button"
            onClick={() => onAction(order.id, 'rejected')}
            className="flex-1 bg-red-100 hover:bg-red-200 text-red-700 py-2 rounded-lg font-medium flex items-center justify-center gap-2 cursor-pointer transition-colors"
        >
            <X size={18} /> ڕەتکردنەوە
        </button>
    </div>
  </div>
);