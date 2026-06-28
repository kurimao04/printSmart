import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/AuthContext';
import { db, storage } from '@/lib/firebase';
import { collection, query, where, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Shop, Order } from '@/lib/types';
import { Printer, FileText, Loader2, Clock, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner';
import { format } from 'date-fns';
import { OperationType, handleFirestoreError } from '@/lib/utils';

export const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [shops, setShops] = useState<Shop[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Form state
  const [selectedShopId, setSelectedShopId] = useState<string>('');
  const [file, setFile] = useState<File | null>(null);
  const [colorMode, setColorMode] = useState<'bw' | 'color'>('bw');
  const [copies, setCopies] = useState<number>(1);

  useEffect(() => {
    if (!user) return;

    const shopsUnsubscribe = onSnapshot(collection(db, 'shops'), (snapshot) => {
      const shopsData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Shop));
      setShops(shopsData.filter(s => s.status === 'approved' || !s.status));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'shops'));

    const ordersQuery = query(collection(db, 'orders'), where('studentId', '==', user.uid));
    const ordersUnsubscribe = onSnapshot(ordersQuery, (snapshot) => {
      const ordersData = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Order));
      setOrders(ordersData.sort((a, b) => b.createdAt?.seconds - a.createdAt?.seconds));
      setLoading(false);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'orders'));

    return () => {
      shopsUnsubscribe();
      ordersUnsubscribe();
    };
  }, [user]);

  const handleFileUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !selectedShopId || !user) {
      toast.error('Please select a shop and a file.');
      return;
    }

    setUploading(true);
    try {
      const storageRef = ref(storage, `prints/${user.uid}/${Date.now()}_${file.name}`);
      const uploadResult = await uploadBytes(storageRef, file);
      const fileUrl = await getDownloadURL(uploadResult.ref);

      const shop = shops.find(s => s.id === selectedShopId);
      const pricePerPage = colorMode === 'color' ? shop?.pricing.colored : shop?.pricing.blackAndWhite;
      const calculatedTotalPrice = (pricePerPage || 5) * copies;
      
      const newOrderRef = doc(collection(db, 'orders'));
      const newOrder = {
        id: newOrderRef.id,
        studentId: user.uid,
        shopId: selectedShopId,
        fileName: file.name,
        fileUrl: fileUrl,
        status: 'pending',
        totalPrice: calculatedTotalPrice,
        options: {
          colorMode,
          copies
        },
        createdAt: serverTimestamp(),
      };

      await setDoc(newOrderRef, newOrder);
      toast.success('Order placed successfully!');
      setFile(null);
      setSelectedShopId('');
    } catch (error) {
      console.error(error);
      toast.error('Failed to place order.');
    } finally {
      setUploading(false);
    }
  };

  const getStatusDisplay = (status: string) => {
    switch (status) {
      case 'pending': return { text: 'Pending', icon: <Clock className="h-3 w-3 mr-1" /> };
      case 'printing': return { text: 'Printing', icon: <Loader2 className="h-3 w-3 mr-1 animate-spin" /> };
      case 'ready': return { text: 'Ready', icon: <CheckCircle2 className="h-3 w-3 mr-1" /> };
      case 'picked_up': return { text: 'Picked Up', icon: <CheckCircle2 className="h-3 w-3 mr-1" /> };
      case 'cancelled': return { text: 'Cancelled', icon: null };
      default: return { text: status, icon: null };
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="grid lg:grid-cols-3 gap-12">
        {/* Left Column: New Order */}
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
            <h2 className="text-xl font-bold tracking-tight text-slate-900 mb-6 flex items-center gap-2">
              <Printer className="h-5 w-5 text-blue-600" />
              New Order
            </h2>
            <form onSubmit={handleFileUpload} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="shop" className="text-slate-600 font-medium">Print Shop</Label>
                <Select value={selectedShopId} onValueChange={setSelectedShopId}>
                  <SelectTrigger className="border-slate-200 shadow-sm rounded-xl bg-slate-50 hover:bg-white transition-colors focus:ring-blue-500">
                    <SelectValue placeholder="Choose shop..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl shadow-lg border-slate-100">
                    {shops.map(shop => (
                      <SelectItem key={shop.id} value={shop.id} className="rounded-lg">
                        {shop.name} {shop.isOpen ? '' : '(Closed)'}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="file" className="text-slate-600 font-medium">Document</Label>
                <Input 
                  id="file" 
                  type="file" 
                  onChange={(e) => setFile(e.target.files?.[0] || null)}
                  accept=".pdf,.jpg,.jpeg,.png,.doc,.docx"
                  className="file:bg-blue-600 file:text-white file:border-0 file:rounded-lg file:mr-4 file:px-4 file:py-1 file:text-sm file:font-semibold hover:file:bg-blue-700 border-slate-200 shadow-sm rounded-xl cursor-pointer py-1.5 h-11 bg-slate-50 hover:bg-white transition-colors focus-visible:ring-blue-500"
                />
              </div>

              <div className="flex gap-4">
                <div className="flex-1 space-y-2">
                  <Label htmlFor="colorMode" className="text-slate-600 font-medium">Color</Label>
                  <Select value={colorMode} onValueChange={(v: 'bw'|'color') => setColorMode(v)}>
                    <SelectTrigger id="colorMode" className="border-slate-200 shadow-sm rounded-xl bg-slate-50 hover:bg-white transition-colors focus:ring-blue-500">
                      <SelectValue placeholder="B&W" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl shadow-lg border-slate-100">
                      <SelectItem value="bw" className="rounded-lg">Black & White</SelectItem>
                      <SelectItem value="color" className="rounded-lg">Color</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex-1 space-y-2">
                  <Label htmlFor="copies" className="text-slate-600 font-medium">Copies</Label>
                  <Input 
                    id="copies" 
                    type="number" 
                    min="1" 
                    max="100" 
                    value={copies}
                    onChange={(e) => setCopies(parseInt(e.target.value) || 1)}
                    className="border-slate-200 shadow-sm rounded-xl bg-slate-50 hover:bg-white transition-colors focus-visible:ring-blue-500"
                  />
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex justify-between items-center text-sm">
                <span className="text-slate-500 font-medium">Estimated Cost</span>
                <span className="font-bold text-lg text-blue-600">
                  ₱{ 
                    (shops.find(s => s.id === selectedShopId) 
                      ? ((colorMode === 'color' ? shops.find(s => s.id === selectedShopId)?.pricing.colored : shops.find(s => s.id === selectedShopId)?.pricing.blackAndWhite) || 5)
                      : 0) * copies 
                  }.00
                </span>
              </div>

              <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-sm rounded-xl h-12 transition-all hover:shadow-md" disabled={uploading || !file || !selectedShopId}>
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    Submit Order <Printer className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>
            </form>
          </div>
        </div>

        {/* Right Column: Order History */}
        <div className="lg:col-span-2 space-y-6">
          <Tabs defaultValue="active" className="w-full">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900">Your Orders</h2>
              <TabsList className="bg-slate-100/50 p-1 rounded-xl h-10">
                <TabsTrigger value="active" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm px-4">Active</TabsTrigger>
                <TabsTrigger value="completed" className="rounded-lg data-[state=active]:bg-white data-[state=active]:text-blue-600 data-[state=active]:shadow-sm px-4">History</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="active" className="space-y-3">
              {orders.filter(o => !['picked_up', 'cancelled'].includes(o.status)).length === 0 ? (
                <div className="py-16 bg-white rounded-2xl text-center border border-dashed border-slate-200 text-slate-500 shadow-sm">
                  <FileText className="h-8 w-8 mx-auto mb-3 text-slate-300" />
                  <p className="text-slate-600 font-medium">No active orders</p>
                  <p className="text-sm text-slate-400 mt-1">Upload a document to get started</p>
                </div>
              ) : (
                orders.filter(o => !['picked_up', 'cancelled'].includes(o.status)).map(order => (
                  <OrderRow key={order.id} order={order} shop={shops.find(s => s.id === order.shopId)} display={getStatusDisplay(order.status)} />
                ))
              )}
            </TabsContent>

            <TabsContent value="completed" className="space-y-3">
              {orders.filter(o => ['picked_up', 'cancelled'].includes(o.status)).map(order => (
                <OrderRow key={order.id} order={order} shop={shops.find(s => s.id === order.shopId)} display={getStatusDisplay(order.status)} />
              ))}
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
};

const OrderRow = ({ order, shop, display }: { order: Order, shop?: Shop, display: any }) => (
  <div className="flex justify-between items-center p-5 border border-slate-100 bg-white shadow-sm rounded-2xl group hover:border-blue-100 transition-colors">
    <div className="space-y-2">
      <div className="flex items-center gap-3">
        <h3 className="font-bold text-slate-900">{order.fileName}</h3>
        <Badge variant="secondary" className="bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-lg font-medium text-xs px-2.5">
          {display.icon} {display.text}
        </Badge>
      </div>
      <div className="flex items-center gap-4 text-sm text-slate-500">
        <span className="font-medium text-slate-700">{shop?.name || 'Unknown'}</span>
        {order.options && (
          <span className="flex items-center gap-2">
            <span className="w-1 h-1 bg-slate-300 rounded-full" />
            <span>{order.options.colorMode === 'color' ? 'Color' : 'B&W'}</span>
            <span className="w-1 h-1 bg-slate-300 rounded-full" />
            <span>{order.options.copies}x</span>
          </span>
        )}
      </div>
    </div>
    
    <div className="text-right space-y-1">
      <div className="text-base font-bold text-slate-900">₱{order.totalPrice.toFixed(2)}</div>
      <div className="text-xs text-slate-400 font-medium">
        {order.createdAt ? format(order.createdAt.toDate(), 'MMM d, h:mm a') : ''}
      </div>
    </div>
  </div>
);
