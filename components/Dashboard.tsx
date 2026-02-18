
import React from 'react';
import { Inspection } from '../types';
import { FileText, MapPin, Calendar, ArrowRight } from 'lucide-react';

interface DashboardProps {
  inspections: Inspection[];
  onNewInspection: () => void;
  onViewHistory: () => void;
  onSelectInspection: (inspection: Inspection) => void;
}

const Dashboard: React.FC<DashboardProps> = ({ inspections, onNewInspection, onViewHistory, onSelectInspection }) => {
  const recent = inspections.sort((a, b) => b.createdAt - a.createdAt).slice(0, 3);

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      {/* Welcome Section */}
      <section className="bg-blue-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="text-2xl font-bold mb-2">Olá, Vistoriador</h2>
          <p className="text-blue-100 text-sm mb-6">Pronto para mais uma vistoria técnica?</p>
          <button 
            onClick={onNewInspection}
            className="bg-white text-blue-900 px-6 py-3 rounded-xl font-bold text-sm flex items-center gap-2 hover:bg-blue-50 transition-colors"
          >
            Iniciar Nova Vistoria
            <ArrowRight size={18} />
          </button>
        </div>
        <div className="absolute -right-8 -bottom-8 opacity-10">
          <ClipboardCheck size={200} />
        </div>
      </section>

      {/* Stats */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 text-xs font-medium uppercase mb-1">Total Realizadas</p>
          <p className="text-2xl font-bold text-slate-800">{inspections.length}</p>
        </div>
        <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
          <p className="text-slate-500 text-xs font-medium uppercase mb-1">Imóveis Atendidos</p>
          <p className="text-2xl font-bold text-slate-800">
            {new Set(inspections.map(i => i.address)).size}
          </p>
        </div>
      </div>

      {/* Recent Inspections */}
      <section>
        <div className="flex justify-between items-center mb-4">
          <h3 className="text-lg font-bold text-slate-800">Vistorias Recentes</h3>
          <button onClick={onViewHistory} className="text-blue-600 text-xs font-semibold">Ver todas</button>
        </div>
        
        {recent.length === 0 ? (
          <div className="bg-white border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center">
            <FileText size={40} className="mx-auto text-slate-300 mb-2" />
            <p className="text-slate-400 text-sm">Nenhuma vistoria encontrada.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {recent.map(inspection => (
              <div 
                key={inspection.id}
                onClick={() => onSelectInspection(inspection)}
                className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex items-start gap-3 cursor-pointer hover:border-blue-200 transition-colors"
              >
                <div className="bg-blue-50 p-3 rounded-xl text-blue-600">
                  <MapPin size={20} />
                </div>
                <div className="flex-1">
                  <h4 className="font-bold text-slate-800 text-sm line-clamp-1">{inspection.address}</h4>
                  <p className="text-xs text-slate-500 mb-2">{inspection.propertyType} • {inspection.type}</p>
                  <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Calendar size={12} />
                    <span>{new Date(inspection.date).toLocaleDateString('pt-BR')}</span>
                  </div>
                </div>
                <div className={`text-[10px] px-2 py-1 rounded-full font-bold uppercase ${
                  inspection.status === 'completed' ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'
                }`}>
                  {inspection.status === 'completed' ? 'Finalizada' : 'Pendente'}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};

import { ClipboardCheck } from 'lucide-react';
export default Dashboard;
