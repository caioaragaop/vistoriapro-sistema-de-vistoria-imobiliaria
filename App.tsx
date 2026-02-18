
import React, { useState, useEffect } from 'react';
import Layout from './components/Layout';
import Dashboard from './components/Dashboard';
import InspectionWizard from './components/InspectionWizard';
import { Inspection } from './types';
import { getAllInspections, deleteInspection } from './utils/storage';
import { FileText, MapPin, Calendar, Trash2, Download, Search, AlertTriangle, X, Check } from 'lucide-react';
import { generatePDF } from './services/pdfService';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'new' | 'history'>('dashboard');
  const [inspections, setInspections] = useState<Inspection[]>([]);
  const [editingInspection, setEditingInspection] = useState<Inspection | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState('');
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  useEffect(() => {
    setInspections(getAllInspections());
  }, [activeTab]);

  const handleStartNew = () => {
    setEditingInspection(undefined);
    setActiveTab('new');
  };

  const handleEdit = (inspection: Inspection) => {
    setEditingInspection(inspection);
    setActiveTab('new');
  };

  const handleComplete = () => {
    setActiveTab('dashboard');
    setInspections(getAllInspections());
  };

  const triggerDelete = (id: string, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDeleteConfirmId(id);
  };

  const confirmDelete = () => {
    if (deleteConfirmId) {
      // 1. Atualiza o estado local IMEDIATAMENTE para feedback visual rápido
      const updatedList = inspections.filter(i => i.id !== deleteConfirmId);
      setInspections(updatedList);
      
      // 2. Persiste a exclusão no storage
      deleteInspection(deleteConfirmId);
      
      // 3. Fecha o modal
      setDeleteConfirmId(null);
    }
  };

  const filteredInspections = inspections.filter(i => {
    const search = searchTerm.toLowerCase();
    const addressMatch = (i.address || '').toLowerCase().includes(search);
    const ownerMatch = (i.ownerName || '').toLowerCase().includes(search);
    const streetMatch = (i.street || '').toLowerCase().includes(search);
    return addressMatch || ownerMatch || streetMatch;
  });

  return (
    <Layout activeTab={activeTab} onTabChange={setActiveTab}>
      {/* Modal de Confirmação de Exclusão Customizado */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-[32px] p-8 shadow-2xl animate-in zoom-in-95 duration-200 text-center">
            <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
              <AlertTriangle size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-800 mb-2">Excluir Vistoria?</h3>
            <p className="text-slate-500 text-sm mb-8">Esta ação não pode ser desfeita. Todos os dados e fotos desta vistoria serão perdidos.</p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteConfirmId(null)}
                className="flex-1 py-4 bg-slate-100 text-slate-600 rounded-2xl font-bold hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmDelete}
                className="flex-1 py-4 bg-red-500 text-white rounded-2xl font-bold hover:bg-red-600 shadow-lg shadow-red-200 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 size={18} /> Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'dashboard' && (
        <Dashboard 
          inspections={inspections} 
          onNewInspection={handleStartNew}
          onViewHistory={() => setActiveTab('history')}
          onSelectInspection={handleEdit}
        />
      )}

      {activeTab === 'new' && (
        <InspectionWizard 
          initialData={editingInspection}
          onComplete={handleComplete}
          onCancel={() => setActiveTab('dashboard')}
        />
      )}

      {activeTab === 'history' && (
        <div className="space-y-4 animate-in fade-in duration-500">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-2xl font-bold text-slate-800">Histórico</h2>
            <div className="bg-blue-100 text-blue-700 text-[10px] font-bold px-3 py-1 rounded-full uppercase tracking-tighter">
              {filteredInspections.length} Registros
            </div>
          </div>
          
          <div className="relative mb-6">
            <Search className="absolute left-4 top-3.5 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Buscar por endereço ou proprietário..."
              className="w-full bg-white border border-slate-200 rounded-2xl p-3.5 pl-12 text-sm focus:ring-2 focus:ring-blue-500 focus:outline-none shadow-sm transition-all"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
            />
          </div>

          {filteredInspections.length === 0 ? (
            <div className="bg-white border-2 border-dashed border-slate-200 rounded-[32px] p-16 text-center">
              <div className="bg-slate-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-200">
                <FileText size={40} />
              </div>
              <p className="text-slate-400 font-medium italic">Nenhuma vistoria encontrada.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredInspections.map(inspection => (
                <div key={inspection.id} className="bg-white p-6 rounded-[32px] border border-slate-100 shadow-sm hover:shadow-md transition-all group">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex items-start gap-4">
                      <div className="bg-blue-50 p-4 rounded-2xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                        <MapPin size={24} />
                      </div>
                      <div className="max-w-[180px] xs:max-w-none">
                        <h4 className="font-bold text-slate-800 text-lg leading-tight line-clamp-1">{inspection.address || 'Sem endereço'}</h4>
                        <p className="text-xs text-slate-500 mt-1">{inspection.ownerName || 'Proprietário n/i'} • <span className="text-blue-600 font-semibold">{inspection.propertyType}</span></p>
                      </div>
                    </div>
                    <span className={`text-[10px] px-3 py-1 rounded-full font-bold uppercase tracking-wider ${
                      inspection.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                    }`}>
                      {inspection.status === 'completed' ? 'Finalizada' : 'Rascunho'}
                    </span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400 mb-6 px-1">
                    <div className="flex items-center gap-1.5">
                      <Calendar size={14} className="text-slate-300" />
                      {new Date(inspection.date).toLocaleDateString('pt-BR')}
                    </div>
                    <div className="w-1 h-1 bg-slate-200 rounded-full"></div>
                    <div className="font-bold text-slate-500 uppercase tracking-tighter">
                      Vistoria de {inspection.type}
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2">
                    <button 
                      onClick={() => handleEdit(inspection)}
                      className="bg-slate-50 text-slate-700 py-3.5 rounded-2xl text-xs font-bold hover:bg-slate-100 transition-colors flex items-center justify-center"
                    >
                      {inspection.status === 'completed' ? 'Visualizar' : 'Editar'}
                    </button>
                    <button 
                      onClick={() => generatePDF(inspection)}
                      className="bg-blue-50 text-blue-700 py-3.5 rounded-2xl text-xs font-bold hover:bg-blue-100 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Download size={14} /> PDF
                    </button>
                    <button 
                      onClick={(e) => triggerDelete(inspection.id, e)}
                      className="bg-red-50 text-red-600 py-3.5 rounded-2xl text-xs font-bold hover:bg-red-100 transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Trash2 size={14} /> Excluir
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </Layout>
  );
};

export default App;
