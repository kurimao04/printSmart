import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { db } from '@/lib/firebase';
import { collection, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Shop } from '@/lib/types';
import { Loader2, MapPin, Check, X, Building2 } from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

export const AdminDashboard: React.FC<{ readOnly?: boolean }> = ({ readOnly }) => {
  const { user } = useAuth();
  const [shops, setShops] = useState<Shop[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const shopsUnsubscribe = onSnapshot(collection(db, 'shops'), (snapshot) => {
      const shopsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Shop));
      shopsData.sort((a, b) => {
        if (a.status === 'pending' && b.status !== 'pending') return -1;
        if (b.status === 'pending' && a.status !== 'pending') return 1;
        return (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0);
      });
      setShops(shopsData);
      setLoading(false);
    });

    return () => shopsUnsubscribe();
  }, [user]);

  const updateShopStatus = async (shopId: string, newStatus: 'approved' | 'rejected') => {
    try {
      await updateDoc(doc(db, 'shops', shopId), { status: newStatus });
      toast.success(`Shop ${newStatus} successfully.`);
    } catch (error) {
      console.error(error);
      toast.error('Failed to update shop status.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  const pendingShops = shops.filter(s => s.status === 'pending');
  const otherShops = shops.filter(s => s.status !== 'pending');

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="mb-10 border-b border-slate-200 pb-6">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Dashboard</h1>
        <p className="text-sm text-slate-500 mt-1">Manage partner shop registrations</p>
      </div>

      <div className="space-y-12">
        <div className="space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2 text-slate-900 tracking-tight">
            Pending Approvals
            {pendingShops.length > 0 && (
              <Badge variant="secondary" className="ml-2 bg-slate-100 text-slate-600 rounded-sm hover:bg-slate-100">{pendingShops.length}</Badge>
            )}
          </h2>
          
          {pendingShops.length === 0 ? (
            <div className="border border-dashed border-slate-200 bg-white rounded-2xl shadow-sm p-16 text-center text-slate-500">
              <Building2 className="h-10 w-10 mx-auto mb-4 text-slate-300" />
              <p className="text-base font-medium text-slate-600">No pending shop applications.</p>
              <p className="text-sm text-slate-400 mt-1">You're all caught up!</p>
            </div>
          ) : (
            <div className="grid gap-4">
              {pendingShops.map(shop => (
                <AdminShopRow key={shop.id} shop={shop} onUpdate={updateShopStatus} readOnly={readOnly} />
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 tracking-tight">Registered Shops</h2>
          <div className="grid gap-4">
            {otherShops.map(shop => (
              <AdminShopRow key={shop.id} shop={shop} onUpdate={updateShopStatus} readOnly={readOnly} />
            ))}
            {otherShops.length === 0 && pendingShops.length === 0 && (
              <div className="text-center py-12 bg-white rounded-2xl border border-slate-100 shadow-sm">
                <p className="text-sm text-slate-500 font-medium">No shops registered yet.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminShopRow = ({ shop, onUpdate, readOnly }: { shop: Shop, onUpdate: any, readOnly?: boolean }) => (
  <div className="p-5 border border-slate-100 bg-white shadow-sm rounded-2xl group hover:border-blue-100 transition-colors">
    <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <h3 className="font-bold text-slate-900">{shop.name}</h3>
          <Badge variant="outline" className={cn("text-[10px] uppercase tracking-wider rounded-md font-medium border-slate-200", shop.status === 'pending' ? 'bg-amber-50 text-amber-700 border-amber-200' : shop.status === 'rejected' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200')}>
            {shop.status || 'approved'}
          </Badge>
        </div>
        <p className="text-sm text-slate-500 flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-slate-400" />
          {shop.address}
        </p>
        <div className="text-xs text-slate-400 pt-1 font-mono">
          Owner ID: {shop.ownerId}
        </div>
      </div>

      {!readOnly && (
        <div className="flex items-center gap-2">
          {shop.status !== 'approved' && (
            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm text-xs h-9 px-4" onClick={() => onUpdate(shop.id, 'approved')}>
              <Check className="h-4 w-4 mr-1" /> Approve
            </Button>
          )}
          {shop.status !== 'rejected' && (
             <Button size="sm" variant="outline" className="rounded-lg shadow-sm text-xs h-9 border-slate-200 hover:bg-red-50 hover:text-red-600" onClick={() => onUpdate(shop.id, 'rejected')}>
              <X className="h-4 w-4 mr-1" /> Reject
            </Button>
          )}
        </div>
      )}
    </div>
  </div>
);
