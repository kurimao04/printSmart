import React from 'react';
import { Button } from '@/components/ui/button';
import { Printer, Upload, Clock, ShieldCheck, ArrowRight } from 'lucide-react';
import { auth } from '@/lib/firebase';
import { signInWithPopup, GoogleAuthProvider } from 'firebase/auth';
import { toast } from 'sonner';

export const LandingPage: React.FC = () => {
  const handleLogin = async (intendedRole: 'student' | 'shop_owner' = 'student') => {
    try {
      localStorage.setItem('intended_role', intendedRole);
      const provider = new GoogleAuthProvider();
      await signInWithPopup(auth, provider);
      toast.success('Welcome to PrintSmart!');
    } catch (error) {
      console.error(error);
      toast.error('Failed to sign in.');
    }
  };

  return (
    <div className="bg-slate-50/50">
      {/* Hero Section */}
      <section className="relative pt-32 pb-24 overflow-hidden border-b border-indigo-100/50">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50/80 via-white to-indigo-50/80 -z-10" />
        <div className="absolute top-0 right-0 -translate-y-12 translate-x-1/3 w-96 h-96 bg-blue-400/10 rounded-full blur-3xl -z-10" />
        
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-10 relative z-10">
          <div className="space-y-6">
            <h1 className="text-5xl md:text-7xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Print requests,<br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-indigo-600">simplified.</span>
            </h1>
            <p className="text-xl text-slate-600 max-w-2xl mx-auto leading-relaxed">
              Upload documents, choose a local partner, and pick up when ready. 
              Built for students who value their time.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row justify-center gap-4 pt-4">
            <Button size="lg" className="h-14 px-8 text-lg bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-md shadow-blue-500/20 transition-all hover:-translate-y-0.5" onClick={() => handleLogin('student')}>
              Get Started
            </Button>
            <Button size="lg" variant="outline" className="h-14 px-8 text-lg rounded-xl border-slate-200 bg-white shadow-sm hover:bg-slate-50 transition-all hover:-translate-y-0.5" onClick={() => handleLogin('shop_owner')}>
              Partner With Us
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid md:grid-cols-3 gap-8">
          <Feature 
            icon={<Upload className="h-6 w-6 text-blue-600" />}
            title="Upload Anywhere"
            description="Send PDFs and documents directly from your device."
          />
          <Feature 
            icon={<Clock className="h-6 w-6 text-indigo-600" />}
            title="Zero Wait Time"
            description="Get notified immediately when your prints are ready."
          />
          <Feature 
            icon={<ShieldCheck className="h-6 w-6 text-emerald-600" />}
            title="Cashless Payments"
            description="Pay securely online before you arrive."
          />
        </div>
      </section>

      {/* How it Works */}
      <section className="bg-white py-24 border-t border-slate-100">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-16 text-center">
            <h2 className="text-3xl font-bold text-slate-900 tracking-tight">How it works</h2>
            <p className="text-slate-500 mt-2">Get your prints in four simple steps</p>
          </div>
          <div className="grid md:grid-cols-4 gap-8 relative">
            <div className="hidden md:block absolute top-[28px] left-[10%] right-[10%] h-0.5 bg-slate-100 -z-10" />
            <Step number="1" title="Upload" description="Select your file." />
            <Step number="2" title="Select" description="Choose a partner shop." />
            <Step number="3" title="Pay" description="Confirm your order digitally." />
            <Step number="4" title="Pick Up" description="Collect when notified." />
          </div>
        </div>
      </section>
    </div>
  );
};

const Feature = ({ icon, title, description }: { icon?: React.ReactNode, title: string, description: string }) => (
  <div className="bg-white p-8 rounded-2xl border border-slate-100 shadow-sm space-y-4 hover:shadow-md transition-shadow">
    {icon && (
      <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center mb-6">
        {icon}
      </div>
    )}
    <h3 className="text-xl font-bold text-slate-900 tracking-tight">{title}</h3>
    <p className="text-slate-500 leading-relaxed">{description}</p>
  </div>
);

const Step = ({ number, title, description }: { number: string, title: string, description: string }) => (
  <div className="space-y-4">
    <div className="w-14 h-14 bg-blue-50 text-blue-600 rounded-2xl flex items-center justify-center text-xl font-bold mx-auto border-4 border-white shadow-sm">{number}</div>
    <div className="text-center">
      <h3 className="text-lg font-bold text-slate-900 tracking-tight">{title}</h3>
      <p className="text-slate-500 text-sm mt-2">{description}</p>
    </div>
  </div>
);
