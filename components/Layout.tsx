
import React from 'react';
import { ClipboardCheck, Home, PlusCircle, History } from 'lucide-react';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: 'dashboard' | 'new' | 'history';
  onTabChange: (tab: 'dashboard' | 'new' | 'history') => void;
}

const Layout: React.FC<LayoutProps> = ({ children, activeTab, onTabChange }) => {
  return (
    <div className="flex flex-col min-h-screen bg-slate-50">
      {/* Header */}
      <header className="bg-blue-900 text-white p-4 shadow-md sticky top-0 z-50">
        <div className="max-w-4xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2">
            <ClipboardCheck size={28} className="text-blue-300" />
            <h1 className="text-xl font-bold tracking-tight">VistoriaPro</h1>
          </div>
          <div className="text-xs text-blue-200">
            Perícia Imobiliária Digital
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 pb-24">
        {children}
      </main>

      {/* Mobile Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 bg-white border-t border-slate-200 flex justify-around p-3 z-50 shadow-lg md:max-w-4xl md:mx-auto md:rounded-t-2xl">
        <button 
          onClick={() => onTabChange('dashboard')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'dashboard' ? 'text-blue-900' : 'text-slate-400'}`}
        >
          <Home size={22} />
          <span className="text-[10px] font-medium">Início</span>
        </button>
        <button 
          onClick={() => onTabChange('new')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'new' ? 'text-blue-900' : 'text-slate-400'}`}
        >
          <PlusCircle size={22} />
          <span className="text-[10px] font-medium">Nova Vistoria</span>
        </button>
        <button 
          onClick={() => onTabChange('history')}
          className={`flex flex-col items-center gap-1 ${activeTab === 'history' ? 'text-blue-900' : 'text-slate-400'}`}
        >
          <History size={22} />
          <span className="text-[10px] font-medium">Histórico</span>
        </button>
      </nav>
    </div>
  );
};

export default Layout;
