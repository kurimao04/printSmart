export interface UserProfile {
  uid: string;
  email: string;
  displayName: string | null;
  role: 'student' | 'shop_owner' | 'admin';
  createdAt: any;
}

export interface Shop {
  id: string;
  ownerId: string;
  name: string;
  address: string;
  pricing: {
    blackAndWhite: number;
    colored: number;
  };
  isOpen: boolean;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: any;
}

export interface Order {
  id: string;
  studentId: string;
  shopId: string;
  fileName: string;
  fileUrl: string;
  status: 'pending' | 'printing' | 'ready' | 'picked_up' | 'cancelled';
  totalPrice: number;
  options?: {
    colorMode: 'bw' | 'color';
    copies: number;
  };
  createdAt: any;
}
