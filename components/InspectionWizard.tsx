
import React, { useState, useEffect } from 'react';
import { Inspection, PropertyType, InspectionType, Room, ConservationState, InspectionItem } from '../types';
import { DEFAULT_ROOMS, getItemsForRoom } from '../constants';
import { saveInspection } from '../utils/storage';
import { generatePDF } from '../services/pdfService';
import { ChevronRight, ChevronLeft, Home, Building2, MapPin, Camera, Save, CheckCircle, Plus, Trash2, X, Loader2, Edit2, User, Fingerprint, Check, AlertTriangle } from 'lucide-react';

interface WizardProps {
  initialData?: Inspection;
  onComplete: () => void;
  onCancel: () => void;
}

const InspectionWizard: React.FC<WizardProps> = ({ initialData, onComplete, onCancel }) => {
  const [step, setStep] = useState(1);
  const [isGeneratingPDF, setIsGeneratingPDF] = useState(false);
  const [formData, setFormData] = useState<Inspection>(initialData || {
    id: crypto.randomUUID(),
    propertyType: PropertyType.APARTMENT,
    address: '',
    street: '',
    number: '',
    neighborhood: '',
    city: '',
    ownerName: '',
    ownerCpfCnpj: '',
    tenantName: '',
    tenantCpfCnpj: '',
    date: new Date().toISOString().split('T')[0],
    type: InspectionType.ENTRY,
    generalNotes: '',
    rooms: [],
    createdAt: Date.now(),
    status: 'draft'
  });

  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [tempName, setTempName] = useState('');
  const [roomToDeleteId, setRoomToDeleteId] = useState<string | null>(null);

  useEffect(() => {
    const fullAddress = `${formData.street}${formData.number ? `, ${formData.number}` : ''}${formData.neighborhood ? ` - ${formData.neighborhood}` : ''}${formData.city ? `, ${formData.city}` : ''}`;
    if (fullAddress !== formData.address) {
      setFormData(prev => ({ ...prev, address: fullAddress }));
    }
  }, [formData.street, formData.number, formData.neighborhood, formData.city]);

  useEffect(() => {
    saveInspection(formData);
  }, [formData]);

  const updateFormData = (updates: Partial<Inspection>) => {
    setFormData(prev => ({ ...prev, ...updates }));
  };

  const startRenaming = (roomId: string, currentName: string) => {
    setRenamingId(roomId);
    setTempName(currentName);
  };

  const confirmRenaming = () => {
    if (renamingId && tempName.trim()) {
      updateFormData({
        rooms: formData.rooms.map(r => r.id === renamingId ? { ...r, name: tempName.trim() } : r)
      });
    }
    setRenamingId(null);
    setTempName('');
  };

  const addRoom = (name: string, shouldRename: boolean = false) => {
    if (!name || name.trim() === '') return;
    const itemsList = getItemsForRoom(name);
    const newId = crypto.randomUUID();
    
    const newRoom: Room = {
      id: newId,
      name: name.trim(),
      items: itemsList.map(itemName => ({
        id: crypto.randomUUID(),
        name: itemName,
        description: '',
        conservation: ConservationState.GOOD,
        technicalNotes: '',
        photos: []
      }))
    };
    
    const updatedRooms = [...formData.rooms, newRoom];
    updateFormData({ rooms: updatedRooms });

    if (shouldRename) {
      startRenaming(newId, name);
    }
  };

  const confirmRemoveRoom = () => {
    if (roomToDeleteId) {
      updateFormData({ rooms: formData.rooms.filter(r => r.id !== roomToDeleteId) });
      setRoomToDeleteId(null);
    }
  };

  const updateItem = (roomId: string, itemId: string, updates: Partial<InspectionItem>) => {
    const updatedRooms = formData.rooms.map(room => {
      if (room.id !== roomId) return room;
      return {
        ...room,
        items: room.items.map(item => item.id === itemId ? { ...item, ...updates } : item)
      };
    });
    updateFormData({ rooms: updatedRooms });
  };

  const handlePhotoUpload = (roomId: string, itemId: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const currentItem = formData.rooms.find(r => r.id === roomId)?.items.find(i => i.id === itemId);
      if (currentItem) {
        updateItem(roomId, itemId, {
          photos: [...currentItem.photos, { id: crypto.randomUUID(), url: base64String, timestamp: Date.now() }]
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const removePhoto = (roomId: string, itemId: string, photoId: string) => {
    const currentItem = formData.rooms.find(r => r.id === roomId)?.items.find(i => i.id === itemId);
    if (currentItem) {
      updateItem(roomId, itemId, {
        photos: currentItem.photos.filter(p => p.id !== photoId)
      });
    }
  };

  const finalize = async () => {
    try {
      setIsGeneratingPDF(true);
      const finalData = { ...formData, status: 'completed' as const };
      saveInspection(finalData);
      await new Promise(resolve => setTimeout(resolve, 500));
      await generatePDF(finalData);
      onComplete();
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Houve um erro ao gerar o relatório PDF.");
    } finally {
      setIsGeneratingPDF(false);
    }
  };

  const activeRoom = formData.rooms.find(r => r.id === activeRoomId);

  return (
    <div className="pb-20">
      {/* Room Deletion Confirmation Modal */}
      {roomToDeleteId && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-[32px] p-8 shadow-2xl animate-in zoom-in-95 duration-200 text-center">
            <div className="bg-red-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 text-red-500">
              <AlertTriangle size={40} />
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Remover Ambiente?</h3>
            <p className="text-slate-500 text-sm mb-8">Todos os itens e fotos deste ambiente serão excluídos permanentemente.</p>
            
            <div className="flex gap-3">
              <button 
                onClick={() => setRoomToDeleteId(null)}
                className="flex-1 py-4 bg-slate-100 text-slate-700 rounded-2xl font-bold hover:bg-slate-200 transition-colors"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmRemoveRoom}
                className="flex-1 py-4 bg-red-600 text-white rounded-2xl font-bold hover:bg-red-700 shadow-lg shadow-red-100 transition-colors flex items-center justify-center gap-2"
              >
                <Trash2 size={18} /> Excluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Renaming Overlay UI */}
      {renamingId && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-6 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-sm rounded-3xl p-6 shadow-2xl animate-in zoom-in-95 duration-200">
            <h4 className="text-lg font-bold text-slate-800 mb-4">Renomear Ambiente</h4>
            <input 
              autoFocus
              type="text" 
              className="w-full bg-white border border-slate-300 rounded-xl p-4 text-lg font-semibold text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none mb-6"
              value={tempName}
              onChange={(e) => setTempName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && confirmRenaming()}
            />
            <div className="flex gap-3">
              <button onClick={() => setRenamingId(null)} className="flex-1 py-3 font-bold text-slate-500 bg-slate-100 rounded-xl">Cancelar</button>
              <button onClick={confirmRenaming} className="flex-1 py-3 font-bold text-white bg-blue-900 rounded-xl flex items-center justify-center gap-2">
                <Check size={20} /> Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Progress Bar */}
      <div className="mb-6">
        <div className="flex justify-between text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-2">
          <span className={step >= 1 ? 'text-blue-900' : ''}>Imóvel</span>
          <span className={step >= 2 ? 'text-blue-900' : ''}>Ambientes</span>
          <span className={step >= 3 ? 'text-blue-900' : ''}>Itens</span>
          <span className={step >= 4 ? 'text-blue-900' : ''}>Resumo</span>
        </div>
        <div className="h-1.5 w-full bg-slate-200 rounded-full overflow-hidden">
          <div className="h-full bg-blue-900 transition-all duration-300" style={{ width: `${(step / 4) * 100}%` }} />
        </div>
      </div>

      {step === 1 && (
        <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
              <Building2 size={20} className="text-blue-600" />
              Dados do Imóvel
            </h3>
            <div className="grid grid-cols-1 gap-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Imóvel</label>
                  <select className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500" value={formData.propertyType} onChange={e => updateFormData({ propertyType: e.target.value as PropertyType })}>
                    {Object.values(PropertyType).map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tipo de Vistoria</label>
                  <select className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500" value={formData.type} onChange={e => updateFormData({ type: e.target.value as InspectionType })}>
                    {Object.values(InspectionType).map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Rua / Avenida</label>
                <input type="text" placeholder="Ex: Av. Paulista" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500" value={formData.street} onChange={e => updateFormData({ street: e.target.value })} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Número</label>
                  <input type="text" placeholder="Ex: 123" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500" value={formData.number} onChange={e => updateFormData({ number: e.target.value })} />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Bairro</label>
                  <input type="text" placeholder="Ex: Centro" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500" value={formData.neighborhood} onChange={e => updateFormData({ neighborhood: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Cidade</label>
                <input type="text" placeholder="Ex: São Paulo" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500" value={formData.city} onChange={e => updateFormData({ city: e.target.value })} />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Data da Vistoria</label>
                <input type="date" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900" value={formData.date} onChange={e => updateFormData({ date: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2"><User size={20} className="text-blue-600" /> Dados do Proprietário</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo</label>
                <input type="text" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900" value={formData.ownerName} onChange={e => updateFormData({ ownerName: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1"><Fingerprint size={12}/> CPF/CNPJ</label>
                <input type="text" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900" value={formData.ownerCpfCnpj} onChange={e => updateFormData({ ownerCpfCnpj: e.target.value })} />
              </div>
            </div>
          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2"><User size={20} className="text-slate-400" /> Dados do Inquilino</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nome Completo</label>
                <input type="text" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900" value={formData.tenantName} onChange={e => updateFormData({ tenantName: e.target.value })} />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1"><Fingerprint size={12}/> CPF/CNPJ</label>
                <input type="text" className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900" value={formData.tenantCpfCnpj} onChange={e => updateFormData({ tenantCpfCnpj: e.target.value })} />
              </div>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-slate-200">
            <h3 className="text-lg font-bold text-slate-900 mb-2 flex items-center gap-2">
              <Home size={20} className="text-blue-600" />
              Gestão de Ambientes
            </h3>
            <p className="text-xs text-slate-500 mb-4">Selecione os ambientes padrão ou adicione personalizados:</p>

            <div className="flex flex-wrap gap-2 mb-6">
              {DEFAULT_ROOMS.map(r => (
                <button key={r} onClick={() => addRoom(r)} className="bg-blue-50 text-blue-700 px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-blue-100 transition-colors flex items-center gap-1">
                  <Plus size={14} /> {r}
                </button>
              ))}
              <button 
                onClick={() => addRoom('Novo Ambiente', true)}
                className="bg-slate-900 text-white px-4 py-2 rounded-lg text-xs font-bold hover:bg-black transition-colors flex items-center gap-1 shadow-md"
              >
                <Plus size={14} /> Adicionar Outro
              </button>
            </div>

            <div className="space-y-2">
              {formData.rooms.length === 0 ? (
                <div className="text-center py-10 bg-slate-50 rounded-xl border border-dashed border-slate-200">
                  <p className="text-slate-400 text-sm">Nenhum ambiente adicionado.</p>
                </div>
              ) : (
                formData.rooms.map(room => (
                  <div key={room.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-slate-200 hover:border-blue-300 transition-all">
                    <div className="flex items-center gap-3 cursor-pointer group flex-1" onClick={() => startRenaming(room.id, room.name)}>
                      <div className="bg-slate-50 p-1.5 rounded-md border border-slate-200 group-hover:border-blue-300">
                        <Edit2 size={12} className="text-slate-400 group-hover:text-blue-600" />
                      </div>
                      <span className="text-sm font-bold text-slate-800">{room.name}</span>
                    </div>
                    <button 
                      onClick={(e) => { e.stopPropagation(); setRoomToDeleteId(room.id); }} 
                      className="text-red-500 p-2 hover:bg-red-50 rounded-lg transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {step === 3 && (
        <div className="space-y-4 animate-in slide-in-from-right-4 duration-300">
          {!activeRoomId ? (
            <div className="grid grid-cols-1 gap-3">
              <h3 className="text-lg font-bold text-slate-900 mb-2 px-1">Selecione para vistoriar:</h3>
              {formData.rooms.map(room => {
                const completedItems = room.items.filter(i => i.description || i.photos.length > 0).length;
                return (
                  <button key={room.id} onClick={() => setActiveRoomId(room.id)} className="bg-white p-4 rounded-2xl border border-slate-200 flex items-center justify-between hover:border-blue-400 transition-all text-left group">
                    <div>
                      <h4 className="font-bold text-slate-900">{room.name}</h4>
                      <p className="text-[10px] text-slate-500 uppercase font-bold tracking-tighter">
                        {completedItems} / {room.items.length} ITENS CONCLUÍDOS
                      </p>
                    </div>
                    <ChevronRight className="text-slate-300 group-hover:text-blue-600" />
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-6">
              <button onClick={() => setActiveRoomId(null)} className="flex items-center gap-2 text-blue-700 font-bold text-sm mb-4">
                <ChevronLeft size={18} /> Voltar para lista de ambientes
              </button>
              
              <div className="bg-blue-900 p-4 rounded-2xl text-white mb-6 flex justify-between items-center shadow-lg">
                <h2 className="text-xl font-bold">{activeRoom?.name}</h2>
                <button 
                  onClick={() => activeRoom && startRenaming(activeRoom.id, activeRoom.name)}
                  className="bg-blue-800/50 p-2.5 rounded-xl text-white hover:bg-blue-700 border border-blue-700/50 flex items-center gap-2 text-xs font-bold transition-colors"
                >
                  <Edit2 size={14} /> Renomear
                </button>
              </div>

              {activeRoom?.items.map(item => (
                <div key={item.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm space-y-4">
                  <div className="flex justify-between items-center">
                    <h4 className="font-bold text-slate-900 text-lg">{item.name}</h4>
                    <select className={`text-xs font-bold px-3 py-1.5 rounded-lg border-none focus:ring-0 ${
                      item.conservation === ConservationState.NEW ? 'bg-emerald-100 text-emerald-700' : 
                      item.conservation === ConservationState.GOOD ? 'bg-blue-100 text-blue-700' : 
                      item.conservation === ConservationState.REGULAR ? 'bg-yellow-100 text-yellow-800' : 
                      'bg-red-100 text-red-700'
                    }`} value={item.conservation} onChange={e => updateItem(activeRoom.id, item.id, { conservation: e.target.value as ConservationState })}>
                      {Object.values(ConservationState).map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-700 uppercase mb-1">Descrição do Estado</label>
                    <textarea 
                      placeholder="Ex: Pintura nova, sem manchas. Piso nivelado." 
                      className="w-full bg-white border border-slate-300 rounded-xl p-3 text-sm text-slate-900 focus:ring-2 focus:ring-blue-500 min-h-[80px]" 
                      value={item.description} 
                      onChange={e => updateItem(activeRoom.id, item.id, { description: e.target.value })} 
                    />
                  </div>
                  <div className="flex gap-2">
                    <label className="w-full bg-blue-50 text-blue-700 p-3 rounded-xl text-xs font-bold border border-blue-100 flex items-center justify-center gap-2 cursor-pointer">
                      <Camera size={16} /> Tirar Foto
                      <input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => handlePhotoUpload(activeRoom.id, item.id, e)} />
                    </label>
                  </div>
                  {item.photos.length > 0 && (
                    <div className="grid grid-cols-3 gap-2 pt-2">
                      {item.photos.map(p => (
                        <div key={p.id} className="relative aspect-square rounded-lg overflow-hidden border border-slate-200">
                          <img src={p.url} className="w-full h-full object-cover" />
                          <button onClick={() => removePhoto(activeRoom.id, item.id, p.id)} className="absolute top-1 right-1 bg-red-600 text-white p-1 rounded-full shadow-lg"><X size={12} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {step === 4 && (
        <div className="space-y-6 animate-in slide-in-from-right-4 duration-300">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 text-center">
            <div className="bg-green-100 w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 text-green-600"><CheckCircle size={32} /></div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Vistoria Pronta!</h3>
            <p className="text-sm text-slate-500 mb-6">Confira os dados antes de gerar o relatório oficial.</p>
            <div className="text-left space-y-4 bg-slate-50 p-4 rounded-2xl mb-6">
              <div><span className="text-[10px] font-bold text-slate-700 uppercase">Endereço</span><p className="text-sm font-bold text-slate-800">{formData.address}</p></div>
              <div className="grid grid-cols-2 gap-4">
                <div><span className="text-[10px] font-bold text-slate-700 uppercase">Ambientes</span><p className="text-sm font-bold text-slate-800">{formData.rooms.length}</p></div>
                <div><span className="text-[10px] font-bold text-slate-700 uppercase">Fotos Totais</span><p className="text-sm font-bold text-slate-800">{formData.rooms.reduce((acc, r) => acc + r.items.reduce((ai, i) => ai + i.photos.length, 0), 0)}</p></div>
              </div>
            </div>
            <button onClick={finalize} disabled={isGeneratingPDF} className="w-full bg-blue-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2 shadow-xl shadow-blue-900/20 disabled:bg-blue-300">
              {isGeneratingPDF ? <><Loader2 size={20} className="animate-spin" /> Gerando Relatório...</> : <><Save size={20} /> Finalizar e Gerar PDF</>}
            </button>
          </div>
        </div>
      )}

      {!isGeneratingPDF && (
        <div className="fixed bottom-20 left-4 right-4 flex gap-3 md:max-w-4xl md:mx-auto">
          {step > 1 && !activeRoomId && (
            <button onClick={() => setStep(step - 1)} className="flex-1 bg-white border border-slate-300 text-slate-700 py-4 rounded-2xl font-bold flex items-center justify-center gap-2">
              <ChevronLeft size={20} /> Voltar
            </button>
          )}
          {step < 4 && !activeRoomId && (
            <button onClick={() => {
                if (step === 1 && (!formData.street || !formData.city)) { alert('Informe pelo menos a rua e a cidade do imóvel.'); return; }
                if (step === 2 && formData.rooms.length === 0) { alert('Adicione pelo menos um ambiente.'); return; }
                setStep(step + 1);
            }} className="flex-[2] bg-blue-900 text-white py-4 rounded-2xl font-bold flex items-center justify-center gap-2">
              Continuar <ChevronRight size={20} />
            </button>
          )}
          {step === 1 && <button onClick={onCancel} className="flex-1 bg-slate-100 text-slate-700 py-4 rounded-2xl font-bold">Cancelar</button>}
        </div>
      )}
    </div>
  );
};

export default InspectionWizard;
