import React, { useEffect, useState } from 'react';
import { db } from '../services/mockDb';
import { User, Order } from '../types';
import { Plus, Trash2, Save, X, User as UserIcon, Edit2, Phone, FileText, Mail, CreditCard } from 'lucide-react';
import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

export const UserManagement = () => {
  const [users, setUsers] = useState<User[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [isAdding, setIsAdding] = useState(false);
  const [newUser, setNewUser] = useState({ name: '', email: '', password: '', phone: '' });

  // State for inline editing
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({ name: '', email: '', phone: '' });
  const [isExporting, setIsExporting] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    setUsers(db.getUsers());
    setOrders(db.getOrders());
    return db.subscribe('users', () => {
        setUsers(db.getUsers());
        setOrders(db.getOrders());
    });
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUser.name || !newUser.email || !newUser.password) return;
    
    // Check if email already exists
    if (users.some(u => u.email === newUser.email)) {
        alert("بەکارهێنەرێک بەم ئیمەیڵە بوونی هەیە.");
        return;
    }

    db.addUser(newUser.name, newUser.email, newUser.password, newUser.phone);
    setNewUser({ name: '', email: '', password: '', phone: '' });
    setIsAdding(false);
  };

  const handleDelete = (uid: string) => {
    if (confirm('دڵنیایت لە سڕینەوەی ئەم کڕیارە؟ ئەمە هەموو تۆمارەکانی قەرز دەسڕێتەوە.')) {
        db.deleteUser(uid);
    }
  };

  const startEditing = (user: User) => {
    setEditingId(user.uid);
    setEditForm({
      name: user.name,
      email: user.email,
      phone: user.phone || ''
    });
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditForm({ name: '', email: '', phone: '' });
  };

  const handleSaveEdit = (uid: string) => {
      if (!editForm.name || !editForm.email) return;

      db.updateUser(uid, {
          name: editForm.name,
          email: editForm.email,
          phone: editForm.phone
      });
      setEditingId(null);
  };

  const handleExportPDF = async () => {
    setIsExporting(true);
    try {
        const doc = new jsPDF();

        // 1. Try to fetch Arabic font to support Kurdish characters
        try {
            const fontUrl = 'https://fonts.gstatic.com/s/amiri/v28/J7aRnpd8CGxBHqUpsjIw7w.ttf'; 
            const response = await fetch(fontUrl);
            if (response.ok) {
                const buffer = await response.arrayBuffer();
                let binary = '';
                const bytes = new Uint8Array(buffer);
                const len = bytes.byteLength;
                for (let i = 0; i < len; i++) {
                    binary += String.fromCharCode(bytes[i]);
                }
                const base64Font = window.btoa(binary);

                doc.addFileToVFS("Amiri-Regular.ttf", base64Font);
                doc.addFont("Amiri-Regular.ttf", "Amiri", "normal");
                doc.setFont("Amiri");
            }
        } catch (e) {
            console.error("Failed to load font, falling back to default", e);
        }

        doc.setFontSize(18);
        doc.text("Shop Ledger - Customer Report", 14, 20);
        doc.setFontSize(10);
        doc.text(`Generated on: ${new Date().toLocaleDateString()} ${new Date().toLocaleTimeString()}`, 14, 28);

        const tableData = users
            .filter(u => u.role !== 'admin')
            .map(user => {
                const userOrders = orders.filter(o => o.customerId === user.uid).sort((a,b) => b.timestamp - a.timestamp);
                const orderHistoryStr = userOrders.map(o => {
                    const date = new Date(o.timestamp).toLocaleDateString();
                    return `${date}: ${o.totalPrice.toLocaleString()} IQD (${o.items.length} items)`;
                }).join('\n');

                return [
                    user.name,
                    user.phone || '-',
                    user.email,
                    `${user.current_debt.toLocaleString()} IQD`,
                    orderHistoryStr || 'No orders'
                ];
            });

        autoTable(doc, {
            head: [['Name', 'Phone', 'Email', 'Current Debt', 'Order History']],
            body: tableData,
            startY: 35,
            styles: {
                font: 'Amiri',
                fontSize: 9,
                cellPadding: 3,
                valign: 'top',
                halign: 'right'
            },
            headStyles: {
                fillColor: [63, 81, 181],
                textColor: 255,
                halign: 'left'
            },
        });

        doc.save("shop_customers_report.pdf");
    } catch (err) {
        console.error(err);
        alert("Failed to generate PDF");
    } finally {
        setIsExporting(false);
    }
  };

  const filteredUsers = users.filter(u => 
    u.role !== 'admin' && 
    (u.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
     u.phone?.includes(searchTerm) || 
     u.email.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <h2 className="text-2xl font-bold text-gray-800">بەڕێوەبردنی کڕیارەکان</h2>
            <div className="flex gap-2 w-full sm:w-auto">
                <button 
                    onClick={handleExportPDF}
                    disabled={isExporting}
                    className="flex-1 sm:flex-none bg-gray-100 hover:bg-gray-200 text-gray-700 px-4 py-2 rounded-lg flex items-center justify-center gap-2 border border-gray-300 disabled:opacity-50 transition-colors text-sm font-medium"
                >
                    {isExporting ? <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-700"></div> : <FileText size={18} />}
                    <span className="hidden sm:inline">ڕاپۆرت (PDF)</span>
                    <span className="sm:hidden">PDF</span>
                </button>
                <button 
                    onClick={() => setIsAdding(!isAdding)}
                    className="flex-1 sm:flex-none bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg flex items-center justify-center gap-2 shadow-sm text-sm font-medium"
                >
                    {isAdding ? <X size={18} /> : <Plus size={18} />}
                    <span>{isAdding ? 'داخستن' : 'زیادکردنی کڕیار'}</span>
                </button>
            </div>
        </div>
        
        {/* Search Bar */}
        <div className="relative">
            <input 
                type="text" 
                placeholder="گەڕان بەدوای ناو، مۆبایل، یان ئیمەیڵ..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-white border border-gray-300 rounded-lg py-2 pr-4 pl-10 focus:outline-none focus:ring-2 focus:ring-indigo-500 text-sm"
            />
            {/* Note: Icon position tailored for RTL */}
            <div className="absolute left-3 top-2.5 text-gray-400">
               <span className="text-xs">🔍</span>
            </div>
        </div>
      </div>

      {isAdding && (
        <form onSubmit={handleAdd} className="bg-white p-5 rounded-xl shadow-sm border border-gray-200 animate-in fade-in slide-in-from-top-4">
            <h3 className="font-bold mb-4 flex items-center gap-2"><UserIcon size={20} /> هەژماری کڕیاری نوێ</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input 
                    placeholder="ناوی تەواو"
                    value={newUser.name}
                    onChange={e => setNewUser({...newUser, name: e.target.value})}
                    className="border rounded-lg p-2.5 text-sm"
                    required
                />
                <input 
                    type="email"
                    placeholder="ئیمەیڵ"
                    value={newUser.email}
                    onChange={e => setNewUser({...newUser, email: e.target.value})}
                    className="border rounded-lg p-2.5 text-sm text-left"
                    dir="ltr"
                    required
                />
                 <input 
                    type="text"
                    placeholder="مۆبایل"
                    value={newUser.phone}
                    onChange={e => setNewUser({...newUser, phone: e.target.value})}
                    className="border rounded-lg p-2.5 text-sm text-left"
                    dir="ltr"
                />
                 <input 
                    type="text"
                    placeholder="وشەی نهێنی"
                    value={newUser.password}
                    onChange={e => setNewUser({...newUser, password: e.target.value})}
                    className="border rounded-lg p-2.5 text-sm text-left"
                    dir="ltr"
                    required
                />
            </div>
            <div className="mt-4 flex justify-end">
                <button type="submit" className="w-full sm:w-auto bg-green-600 text-white rounded-lg py-2.5 px-8 flex items-center justify-center gap-2 hover:bg-green-700 transition-colors font-bold">
                    <Save size={18} /> دروستکردن
                </button>
            </div>
        </form>
      )}

      {/* Responsive Grid View */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 pb-20 sm:pb-0">
        {filteredUsers.map(user => (
            <div key={user.uid} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 transition-all hover:shadow-md flex flex-col justify-between group">
                {editingId === user.uid ? (
                    <div className="flex flex-col h-full animate-in fade-in">
                        <div className="text-center font-bold text-indigo-900 border-b pb-2 mb-3">دەستکاری هەژمار</div>
                        <div className="space-y-3 flex-1">
                            <div>
                                <label className="text-xs font-semibold text-gray-500 mb-1 block">ناو</label>
                                <input 
                                    className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none" 
                                    value={editForm.name}
                                    onChange={e => setEditForm({...editForm, name: e.target.value})}
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 mb-1 block">مۆبایل</label>
                                <input 
                                    className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left" 
                                    value={editForm.phone}
                                    placeholder="07XX..."
                                    onChange={e => setEditForm({...editForm, phone: e.target.value})}
                                    dir="ltr"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-semibold text-gray-500 mb-1 block">ئیمەیڵ</label>
                                <input 
                                    className="w-full border border-gray-300 rounded p-2 text-sm focus:ring-2 focus:ring-indigo-500 focus:outline-none text-left" 
                                    value={editForm.email}
                                    onChange={e => setEditForm({...editForm, email: e.target.value})}
                                    dir="ltr"
                                />
                            </div>
                        </div>
                        <div className="flex gap-2 mt-4 pt-3 border-t">
                            <button onClick={() => handleSaveEdit(user.uid)} className="flex-1 bg-green-600 text-white py-2 rounded-lg text-sm font-medium hover:bg-green-700 flex items-center justify-center gap-1 transition-colors">
                                <Save size={16} />
                            </button>
                            <button onClick={cancelEditing} className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg text-sm font-medium hover:bg-gray-200 flex items-center justify-center gap-1 transition-colors">
                                <X size={16} />
                            </button>
                        </div>
                    </div>
                ) : (
                    <>
                        <div>
                            <div className="flex items-center gap-3 mb-4">
                                <div className="h-12 w-12 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold text-xl shrink-0">
                                    {user.name.charAt(0)}
                                </div>
                                <div className="overflow-hidden">
                                    <h3 className="font-bold text-gray-900 truncate" title={user.name}>{user.name}</h3>
                                    <p className="text-[10px] text-gray-400 truncate font-mono" dir="ltr">ID: {user.uid.substring(0,6)}</p>
                                </div>
                            </div>

                            <div className="space-y-2 mb-4">
                                <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50/50 p-1.5 rounded">
                                    <Phone size={14} className="text-gray-400 shrink-0" />
                                    <span dir="ltr" className="truncate text-xs font-medium">{user.phone || '---'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-sm text-gray-600 bg-gray-50/50 p-1.5 rounded">
                                    <Mail size={14} className="text-gray-400 shrink-0" />
                                    <span dir="ltr" className="truncate text-xs font-medium">{user.email}</span>
                                </div>
                                <div className={`flex items-center gap-2 text-sm font-bold mt-3 p-2 rounded-lg border ${user.current_debt > 0 ? 'bg-red-50 border-red-100' : 'bg-green-50 border-green-100'}`}>
                                    <CreditCard size={16} className={`${user.current_debt > 0 ? 'text-red-500' : 'text-green-500'} shrink-0`} />
                                    <div className="flex flex-col">
                                        <span className="text-[10px] text-gray-500 leading-tight">قەرزی ئێستا</span>
                                        <span className={`${user.current_debt > 0 ? 'text-red-700' : 'text-green-700'} leading-tight`}>{user.current_debt.toLocaleString()} د.ع</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 pt-3 border-t border-gray-100 opacity-80 group-hover:opacity-100 transition-opacity">
                            <button onClick={() => startEditing(user)} className="flex-1 text-indigo-600 hover:bg-indigo-50 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 border border-transparent hover:border-indigo-100">
                                <Edit2 size={14} /> دەستکاری
                            </button>
                            <div className="w-px h-6 bg-gray-200"></div>
                            <button onClick={() => handleDelete(user.uid)} className="flex-1 text-red-600 hover:bg-red-50 py-2 rounded-lg text-xs font-bold transition-colors flex items-center justify-center gap-1 border border-transparent hover:border-red-100">
                                <Trash2 size={14} /> سڕینەوە
                            </button>
                        </div>
                    </>
                )}
            </div>
        ))}

        {/* Empty State */}
        {filteredUsers.length === 0 && (
             <div className="col-span-full flex flex-col items-center justify-center py-12 text-gray-400 border-2 border-dashed border-gray-200 rounded-xl bg-gray-50">
                <UserIcon size={48} className="mb-3 opacity-20" />
                <p>هیچ کڕیارێک نەدۆزرایەوە.</p>
             </div>
        )}
      </div>
    </div>
  );
};