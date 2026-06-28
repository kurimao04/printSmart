import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { db } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, updateDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shop, Order } from '@/lib/types';
import { Printer, Loader2, Clock, MapPin, Store, Plus } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { OperationType, handleFirestoreError, cn } from '@/lib/utils';

export const ShopDashboard: React.FC = () => {
  const { user } = useAuth();
  const [shop, setShop] = useState<Shop | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [creatingShop, setCreatingShop] = useState(false);

  // New Shop Form
  const [newShopName, setNewShopName] = useState('');
  const [newShopAddress, setNewShopAddress] = useState('');

  useEffect(() => {
    if (!user) return;

    const shopsQuery = query(collection(db, 'shops'), where('ownerId', '==', user.uid));
    const shopUnsubscribe = onSnapshot(shopsQuery, (snapshot) => {
      if (!snapshot.empty) {
        const shopData = { id: snapshot.docs[0].id, ...snapshot.docs[0].data() } as Shop;
        setShop(shopData);
        
        const ordersQuery = query(collection(db, 'orders'), where('shopId', '==', shopData.id));
        const ordersUnsubscribe = onSnapshot(ordersQuery, (orderSnapshot) => {
          const ordersData = orderSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
          setOrders(ordersData.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
          setLoading(false);
        }, (error) => handleFirestoreError(error, OperationType.LIST, 'orders'));

        return () => ordersUnsubscribe();
      } else {
        setLoading(false);
      }
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'shops'));

    return () => shopUnsubscribe();
  }, [user]);

  const handleCreateShop = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setCreatingShop(true);
    try {
      const newShopRef = doc(collection(db, 'shops'));
      const newShop = {
        id: newShopRef.id,
        ownerId: user.uid,
        name: newShopName,
        address: newShopAddress,
        pricing: {
          blackAndWhite: 5,
          colored: 15,
        },
        isOpen: true,
        status: 'pending',
        createdAt: serverTimestamp(),
      };
      await setDoc(newShopRef, newShop);
      toast.success('Shop registered successfully!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to register shop.');
    } finally {
      setCreatingShop(false);
    }
  };

  const updateOrderStatus = async (orderId: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), { status: newStatus });
      toast.success(`Order status updated to ${newStatus}`);
    } catch (error) {
      console.error(error);
      toast.error('Failed to update status.');
    }
  };

  const toggleShopStatus = async () => {
    if (!shop) return;
    try {
      await updateDoc(doc(db, 'shops', shop.id), { isOpen: !shop.isOpen });
      toast.success(`Shop is now ${!shop.isOpen ? 'Open' : 'Closed'}`);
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

  if (!shop) {
    return (
      <div className="max-w-md mx-auto py-20 px-4">
        <div className="border border-slate-100 bg-white shadow-sm p-8 rounded-2xl">
          <div className="mb-6 space-y-2">
            <h2 className="text-xl font-bold tracking-tight flex items-center gap-2 text-slate-900">
              <div className="bg-blue-50 p-2 rounded-lg">
                <Store className="h-5 w-5 text-blue-600" />
              </div>
              Register Shop
            </h2>
            <p className="text-sm text-slate-500">Apply to become a partner shop.</p>
          </div>
          <form onSubmit={handleCreateShop} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="name" className="text-slate-600">Shop Name</Label>
              <Input 
                id="name" 
                placeholder="e.g. Quick Print" 
                value={newShopName}
                onChange={(e) => setNewShopName(e.target.value)}
                required
                className="border-slate-200 shadow-sm rounded-xl focus-visible:ring-blue-500"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="address" className="text-slate-600">Location</Label>
              <Input 
                id="address" 
                placeholder="e.g. 2nd Floor" 
                value={newShopAddress}
                onChange={(e) => setNewShopAddress(e.target.value)}
                required
                className="border-slate-200 shadow-sm rounded-xl focus-visible:ring-blue-500"
              />
            </div>
            <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 rounded-xl shadow-sm mt-4 h-12" disabled={creatingShop}>
              {creatingShop ? <Loader2 className="animate-spin mr-2 h-4 w-4" /> : <Plus className="mr-2 h-4 w-4" />}
              Submit Application
            </Button>
          </form>
        </div>
      </div>
    );
  }

  if (shop?.status === 'pending') {
    return (
      <div className="max-w-md mx-auto py-20 px-4">
        <div className="border border-indigo-100 bg-indigo-50 p-8 rounded-2xl text-center space-y-3 shadow-sm">
          <div className="bg-white w-16 h-16 rounded-full flex items-center justify-center mx-auto shadow-sm mb-2">
            <Clock className="h-8 w-8 text-indigo-400" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-indigo-900">Pending Approval</h2>
          <p className="text-sm text-indigo-600">
            {shop.name} is under review by our team.
          </p>
        </div>
      </div>
    );
  }

  if (shop?.status === 'rejected') {
    return (
      <div className="max-w-md mx-auto py-20 px-4">
        <div className="border border-red-200 bg-red-50 p-8 rounded-2xl text-center space-y-3 shadow-sm">
          <h2 className="text-xl font-bold tracking-tight text-red-900">Application Rejected</h2>
          <p className="text-sm text-red-600">
            Your application for {shop.name} was not approved.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex justify-between items-end border-b border-slate-100 pb-6 mb-8">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">{shop.name}</h1>
          <p className="text-sm text-slate-500 flex items-center gap-1">
            <MapPin className="h-3.5 w-3.5" />
            {shop.address}
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2 bg-white px-3 py-1.5 border border-slate-100 shadow-sm rounded-lg">
            <span className={cn("h-2.5 w-2.5 rounded-full shadow-sm", shop.isOpen ? "bg-emerald-500" : "bg-slate-300")} />
            <span className="text-slate-600 font-medium">{shop.isOpen ? 'Open' : 'Closed'}</span>
          </div>
          <Button variant="outline" size="sm" onClick={toggleShopStatus} className="rounded-lg border-slate-200 shadow-sm hover:bg-slate-50">
            {shop.isOpen ? 'Close Shop' : 'Open Shop'}
          </Button>
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-12">
        {/* Stats Minimal */}
        <div className="lg:col-span-1 space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
            <StatBlock title="Pending" value={orders.filter(o => o.status === 'pending').length} />
            <StatBlock title="Printing" value={orders.filter(o => o.status === 'printing').length} />
            <StatBlock title="Ready" value={orders.filter(o => o.status === 'ready').length} />
          </div>
        </div>

        {/* Orders List */}
        <div className="lg:col-span-3">
          <Tabs defaultValue="incoming" className="w-full">
            <TabsList className="bg-slate-100/50 p-1 rounded-xl h-10 mb-6">
              <TabsTrigger value="incoming" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm px-4">Incoming</TabsTrigger>
              <TabsTrigger value="completed" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm px-4">Completed</TabsTrigger>
            </TabsList>

            <TabsContent value="incoming" className="space-y-3">
              {orders.filter(o => !['picked_up', 'cancelled'].includes(o.status)).length === 0 ? (
                <div className="py-16 text-center border border-dashed border-slate-200 rounded-2xl bg-white shadow-sm text-slate-500">
                  <Printer className="h-8 w-8 mx-auto mb-3 text-slate-300" />
                  <p className="text-sm font-medium">No incoming orders</p>
                </div>
              ) : (
                orders.filter(o => !['picked_up', 'cancelled'].includes(o.status)).map(order => (
                  <ShopOrderRow key={order.id} order={order} onStatusUpdate={updateOrderStatus} />
                ))
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-3">
              {orders.filter(o => ['picked_up', 'cancelled'].includes(o.status)).map(order => (
                <ShopOrderRow key={order.id} order={order} onStatusUpdate={updateOrderStatus} />
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

const StatBlock = ({ title, value }: { title: string, value: number }) => (
  <div className="p-5 border border-slate-100 bg-white shadow-sm rounded-2xl">
    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">{title}</p>
    <p className="text-3xl font-bold text-slate-900 mt-2">{value}</p>
  </div>
);

const ShopOrderRow = ({ order, onStatusUpdate }: { order: Order, onStatusUpdate: any }) => (
  <div className="flex flex-col sm:flex-row justify-between sm:items-center p-5 border border-slate-100 bg-white rounded-2xl shadow-sm gap-4 group hover:border-blue-100 transition-colors">
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <h3 className="font-bold text-slate-900"><a href={order.fileUrl} target="_blank" rel="noreferrer" className="hover:underline hover:text-blue-600">{order.fileName}</a></h3>
        <Badge variant="outline" className="bg-slate-50 text-slate-600 rounded-md font-medium text-[10px] uppercase tracking-wider border-slate-200">
          {order.status}
        </Badge>
      </div>
      <div className="flex items-center gap-4 text-sm text-slate-500">
        <span>{order.createdAt ? format(order.createdAt.toDate(), 'MMM d, h:mm a') : 'Just now'}</span>
        {order.options && (
          <span className="flex items-center gap-2">
            <span className="w-1 h-1 bg-slate-300 rounded-full" />
            <span>{order.options.colorMode === 'color' ? 'Color' : 'B&W'}</span>
            <span className="w-1 h-1 bg-slate-300 rounded-full" />
            <span>{order.options.copies}x</span>
          </span>
        )}
        <span className="w-1 h-1 bg-slate-300 rounded-full hidden sm:block" />
        <span className="font-bold text-slate-700">₱{order.totalPrice.toFixed(2)}</span>
      </div>
    </div>

    <div className="flex items-center gap-2">
      {order.status === 'pending' && (
        <Button size="sm" onClick={() => onStatusUpdate(order.id, 'printing')} className="bg-blue-600 hover:bg-blue-700 rounded-lg shadow-sm text-xs h-9 px-4">
          Start Printing
        </Button>
      )}
      {order.status === 'printing' && (
        <Button size="sm" onClick={() => onStatusUpdate(order.id, 'ready')} className="bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm text-xs h-9 px-4">
          Mark Ready
        </Button>
      )}
      {order.status === 'ready' && (
        <Button size="sm" onClick={() => onStatusUpdate(order.id, 'picked_up')} variant="outline" className="rounded-lg shadow-sm text-xs h-9 px-4 bg-white border-slate-200 hover:bg-slate-50">
          Confirm Pickup
        </Button>
      )}
      {['pending', 'printing'].includes(order.status) && (
        <Button size="sm" variant="ghost" className="text-slate-400 hover:text-red-600 rounded-lg text-xs h-9 hover:bg-red-50" onClick={() => onStatusUpdate(order.id, 'cancelled')}>
          Cancel
        </Button>
      )}
    </div>
  </div>
);
