import React, { useState } from 'react';
import { AuthProvider, useAuth } from './lib/AuthContext';
import { Navbar } from './components/Navbar';
import { LandingPage } from './components/LandingPage';
import { StudentDashboard } from './components/StudentDashboard';
import { ShopDashboard } from './components/ShopDashboard';
import { AdminDashboard } from './components/AdminDashboard';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Toaster } from '@/components/ui/sonner';
import { Button } from '@/components/ui/button';
import { doc, updateDoc } from 'firebase/firestore';
import { db } from './lib/firebase';
import { toast } from 'sonner';
import { Loader2, RefreshCcw, Eye } from 'lucide-react';

const AppContent: React.FC = () => {
  const { user, profile, loading, isAuthReady } = useAuth();
  
  // Local override state for view testing
  const [viewMode, setViewMode] = useState<'admin' | 'student' | 'shop_owner' | null>(null);

  if (!isAuthReady || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-blue-500" />
        </div>
      </div>
    );
  }

  // Determine which role to render
  const effectiveRole = viewMode || profile?.role || 'student';

  const toggleViewMode = () => {
    const roles: ('admin' | 'student' | 'shop_owner')[] = ['admin', 'student', 'shop_owner'];
    const currentIndex = roles.indexOf(effectiveRole);
    const nextRole = roles[(currentIndex + 1) % roles.length];
    setViewMode(nextRole);
    toast.success(`Now viewing as ${nextRole.replace('_', ' ')}`);
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans antialiased text-slate-900">
      <Navbar />
      
      <main>
        {!user ? (
          <LandingPage />
        ) : (
          <div className="space-y-4 pt-6">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
              <div className="bg-white border border-slate-200 rounded-xl p-3 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-2">
                  <Eye className="h-4 w-4 text-slate-400" />
                  <p className="text-sm font-medium text-slate-600">
                    Viewing app as <span className="uppercase font-bold text-slate-700 bg-slate-50 border border-slate-100 px-2 py-0.5 rounded text-xs ml-1">{effectiveRole.replace('_', ' ')}</span>
                  </p>
                </div>
                <Button variant="outline" size="sm" onClick={toggleViewMode} className="h-8 text-xs bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-sm">
                  <RefreshCcw className="h-3 w-3 mr-2 text-slate-400" />
                  Switch View
                </Button>
              </div>
            </div>

            {effectiveRole === 'admin' ? (
              <AdminDashboard readOnly={profile?.role !== 'admin'} />
            ) : effectiveRole === 'student' ? (
              <StudentDashboard />
            ) : (
              <ShopDashboard />
            )}
          </div>
        )}
      </main>

      <Toaster position="bottom-right" />
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </ErrorBoundary>
  );
}
