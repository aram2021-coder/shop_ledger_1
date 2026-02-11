import React, { useEffect, useState, useMemo } from 'react';
import { db } from '../services/mockDb';
import { Order, User } from '../types';
import { Clock, DollarSign, ShoppingBag, Package, ChevronLeft, TrendingUp } from 'lucide-react';

export const CustomerHistory = ({ user }: { user: User }) => {
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    // Filter orders locally since mockDb returns all
    const update = () => {
        const allOrders = db.getOrders();
        setOrders(allOrders.filter(o => o.customerId === user.uid));
    };
    update();
    return db.subscribe('orders', update);
  }, [user.uid]);

  // Calculate statistics
  const stats = useMemo(() => {
    const acceptedOrders = orders.filter(o => o.status === 'accepted');
    
    // Total items bought (sum of quantities in accepted orders)
    const totalItemsBought = acceptedOrders.reduce((total, order) => {
        return total + order.items.reduce((sum, item) => sum + item.quantity, 0);
    }, 0);

    return { totalItemsBought };
  }, [orders]);

  return (
    <div className="space-y-6 pb-20">
      <h2 className="text-2xl font-bold text-gray-900">پوختەی هەژمار</h2>

      {/* Dashboard Widgets */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        
        {/* Total Debt Widget */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-shadow">
           <div className="relative z-10">
              <p className="text-gray-500 font-bold text-sm mb-1">کۆی گشتی قەرز</p>
              <p className="text-3xl font-extrabold text-red-600" dir="ltr">
                {user.current_debt.toLocaleString()} <span className="text-lg text-red-400">د.ع</span>
              </p>
           </div>
           <div className="h-12 w-12 bg-red-50 rounded-full flex items-center justify-center text-red-500 group-hover:scale-110 transition-transform">
              <DollarSign size={24} />
           </div>
        </div>

        {/* Total Items Bought Widget */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 relative overflow-hidden flex items-center justify-between group hover:shadow-md transition-shadow">
           <div className="relative z-10">
              <p className="text-gray-500 font-bold text-sm mb-1">کۆی کڕدراوەکان</p>
              <div className="flex items-baseline gap-2">
                <p className="text-3xl font-extrabold text-indigo-600">{stats.totalItemsBought}</p>
                <span className="text-sm text-gray-400 font-medium">دانە</span>
              </div>
           </div>
           <div className="h-12 w-12 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-500 group-hover:scale-110 transition-transform">
              <ShoppingBag size={24} />
           </div>
        </div>
      </div>

      {/* Order History Section */}
      <div>
        <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center gap-2">
            <Clock size={20} className="text-gray-400" />
            مێژووی داواکارییەکان
        </h3>
        
        {orders.length === 0 ? (
            <div className="text-center py-12 bg-gray-50 rounded-2xl border-2 border-dashed border-gray-200">
                <Package className="w-12 h-12 text-gray-300 mx-auto mb-3 opacity-50" />
                <p className="text-gray-500 font-medium">هیچ داواکارییەکت نییە.</p>
            </div>
        ) : (
            <div className="space-y-3">
                {orders.map(order => (
                    <div key={order.id} className={`p-4 rounded-xl shadow-sm border transition-all hover:shadow-md ${
                        order.status === 'accepted' ? 'bg-green-50 border-green-200' :
                        order.status === 'rejected' ? 'bg-red-50 border-red-200' :
                        'bg-white border-gray-100 hover:border-indigo-100'
                    }`}>
                        <div className="flex justify-between items-start border-b border-gray-200/50 pb-3 mb-3">
                            <div>
                                <div className="flex items-center gap-2 mb-1">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded text-[10px] font-bold ${
                                        order.status === 'accepted' ? 'bg-green-100 text-green-700' :
                                        order.status === 'rejected' ? 'bg-red-100 text-red-700' :
                                        'bg-yellow-100 text-yellow-700'
                                    }`}>
                                        {order.status === 'accepted' ? 'پەسەندکراو' : 
                                         order.status === 'rejected' ? 'ڕەتکراوە' : 'هەڵواسراو'}
                                    </span>
                                    <span className="text-xs text-gray-400 font-medium" dir="ltr">
                                        #{order.id.substring(0, 5)}
                                    </span>
                                </div>
                                <p className="text-xs text-gray-500 font-medium">
                                    {new Date(order.timestamp).toLocaleDateString()} - {new Date(order.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                                </p>
                            </div>
                            <span className="font-bold text-indigo-900 text-lg">{order.totalPrice.toLocaleString()} <span className="text-[10px] text-gray-400">د.ع</span></span>
                        </div>
                        
                        <div className="flex flex-wrap gap-2">
                            {order.items.map((item, i) => (
                                <span key={i} className="text-xs bg-white/60 text-gray-600 px-2 py-1 rounded border border-gray-200">
                                    <span className="font-bold text-indigo-600">{item.quantity}x</span> {item.name}
                                </span>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        )}
      </div>
    </div>
  );
};