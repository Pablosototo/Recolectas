
import React, { useState, useMemo, useEffect, useRef } from 'react';
import { User, PickupRequest, PickupStatus, PickupItem } from '../types';
import { Badge } from './Badge';
import { StatusSummary } from './StatusSummary';
import { CaseDetail } from './CaseDetail';

interface AuxDespachoDashboardProps {
  user: User;
  requests: PickupRequest[];
  reasons: string[];
  onSubmit: (req: any) => void;
  onEdit: (id: string, updates: any) => void;
}

type FormStep = 'CLIENT' | 'INVOICE' | 'PICKUP';

const CLIENT_DATABASE: Record<string, { name: string; email: string; phone: string; address: string }> = {
  'CL-88': {
    name: 'Ferretería Brenes',
    email: 'brenes@ferreteria.com',
    phone: '2255-0011',
    address: 'Heredia Centro, 200m Norte de la UNA'
  },
  'CL-99': {
    name: 'Materiales El Lagar',
    email: 'compras@ellagar.co.cr',
    phone: '2233-4455',
    address: 'Pozos de Santa Ana, frente a la Iglesia'
  }
};

const AuxDespachoDashboard: React.FC<AuxDespachoDashboardProps> = ({ user, requests, reasons, onSubmit, onEdit }) => {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRequest, setEditingRequest] = useState<PickupRequest | null>(null);
  const [drillDownStatus, setDrillDownStatus] = useState<PickupStatus | 'ALL' | null>(null);
  const [currentStep, setCurrentStep] = useState<FormStep>('CLIENT');
  const [isMobile, setIsMobile] = useState(window.innerWidth < 1024);
  const [selectedCaseForDetail, setSelectedCaseForDetail] = useState<PickupRequest | null>(null);
  const invoicePhotoRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth < 1024);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const counts = useMemo(() => {
    const c = {} as Record<PickupStatus, number>;
    Object.values(PickupStatus).forEach(s => c[s] = 0);
    requests.forEach(r => c[r.status]++);
    return c;
  }, [requests]);

  const filteredRequests = useMemo(() => {
    const status = drillDownStatus === null || drillDownStatus === 'ALL' ? 'ALL' : drillDownStatus;
    let base = status === 'ALL' ? requests : requests.filter(r => r.status === status);
    
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      base = base.filter(r => 
        r.clientName.toLowerCase().includes(q) || 
        r.invoiceNumber.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q)
      );
    }
    return base;
  }, [requests, drillDownStatus, searchQuery]);

  const initialFormState = {
    clientCode: '', clientName: '', clientEmail: '', clientPhone: '',
    pickupAddress: 'ENTREGA DIRECTA EN DESPACHO', invoiceNumber: '', invoiceDate: '', invoicePhoto: '',
    returnReason: reasons[0], items: [{ code: '', quantity: 1 }] as PickupItem[]
  };

  const [formData, setFormData] = useState(initialFormState);

  const handleClientCodeChange = (code: string) => {
    const upperCode = code.toUpperCase();
    setFormData(prev => {
      const newState = { ...prev, clientCode: upperCode };
      if (CLIENT_DATABASE[upperCode]) {
        const client = CLIENT_DATABASE[upperCode];
        return { ...newState, clientName: client.name, clientEmail: client.email, clientPhone: client.phone };
      }
      return newState;
    });
  };

  const handleInvoicePhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setFormData(prev => ({ ...prev, invoicePhoto: reader.result as string }));
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingRequest) {
      onEdit(editingRequest.id, { ...formData, status: formData.invoicePhoto ? PickupStatus.PENDING_APPROVAL : PickupStatus.PENDING_INVOICE });
    } else {
      onSubmit(formData);
    }
    resetForm();
  };

  const resetForm = () => {
    setFormData(initialFormState);
    setIsFormOpen(false);
    setEditingRequest(null);
    setCurrentStep('CLIENT');
  };

  const renderCaseList = () => (
    <div className="space-y-3 px-1 pb-10">
      {filteredRequests.length === 0 ? (
        <div className="py-20 text-center opacity-30 italic font-black uppercase tracking-widest">No hay registros coincidentes</div>
      ) : (
        filteredRequests.map(req => (
          <div key={req.id} onClick={() => setSelectedCaseForDetail(req)} className="bg-white dark:bg-zinc-800/80 p-5 rounded-3xl border border-zinc-200 dark:border-white/5 shadow-md transition-all cursor-pointer active:scale-[0.98] hover:border-carbone-teal group">
            <div className="flex justify-between items-start">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-[9px] font-black text-carbone-teal italic bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">{req.id}</span>
                  <Badge status={req.status} />
                </div>
                <h3 className="text-sm font-black text-carbone-charcoal dark:text-white uppercase truncate italic tracking-tighter group-hover:text-carbone-teal transition-colors leading-none">{req.clientName}</h3>
                <p className="text-[9px] font-bold text-zinc-400 mt-2 uppercase italic">Factura: {req.invoiceNumber}</p>
              </div>
              <div className="bg-zinc-50 dark:bg-white/5 p-2 rounded-xl text-zinc-400 group-hover:bg-carbone-teal group-hover:text-carbone-charcoal transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M9 5l7 7-7 7" /></svg>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );

  return (
    <div className="flex flex-col h-full overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal">
      <div className="shrink-0 px-6 py-6 bg-white dark:bg-zinc-900/60 border-b border-zinc-200 dark:border-zinc-800 shadow-sm z-10">
        <div className="max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-4 gap-4">
          <div className="lg:col-span-3 flex items-center justify-between">
            <div className="flex flex-col">
              <h1 className="text-2xl font-black italic uppercase text-carbone-charcoal dark:text-white leading-none">Auxiliar Despacho</h1>
              <p className="text-[10px] text-carbone-teal font-black uppercase tracking-[0.3em] italic mt-1.5 opacity-60">Recepción Directa en Bodega</p>
            </div>
            <button 
              onClick={() => setIsFormOpen(true)}
              className="px-6 py-3.5 bg-carbone-teal text-carbone-charcoal rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg border-b-4 border-teal-800 active:scale-95 transition-all"
            >
              Registrar Devolución
            </button>
          </div>
          <div className="lg:col-span-1 relative group">
            <input 
              type="text" 
              value={searchQuery} 
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar..."
              className="w-full pl-10 pr-4 py-4 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-2xl shadow-inner outline-none focus:border-carbone-teal transition-all font-bold text-xs text-carbone-charcoal dark:text-white"
            />
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        <div className="flex flex-col h-full max-w-[1600px] mx-auto w-full">
          <StatusSummary 
            counts={counts} 
            onSelect={(s) => setDrillDownStatus(s === 'ALL' ? null : s)} 
            selectedStatus={drillDownStatus || 'ALL'} 
            variant={isMobile ? 'grid' : 'horizontal'} 
          />
          <div className="flex-1 overflow-y-auto mt-6 custom-scrollbar">{renderCaseList()}</div>
        </div>
      </div>

      {isFormOpen && (
        <div className="fixed inset-0 z-[200] bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="bg-white dark:bg-zinc-900 w-full max-w-2xl rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden">
            <header className="p-8 border-b flex justify-between items-center">
              <div>
                <h2 className="text-2xl font-black italic uppercase leading-none">Registro en Bodega</h2>
                <p className="text-[10px] text-carbone-teal font-black uppercase tracking-widest mt-1">La mercancía ya está en poder de despacho</p>
              </div>
              <button onClick={resetForm} className="p-3 bg-zinc-100 dark:bg-white/5 rounded-2xl hover:text-carbone-red transition-all">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </header>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-8 space-y-6 max-h-[70vh]">
              {currentStep === 'CLIENT' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Código Cliente</label>
                      <input type="text" value={formData.clientCode} onChange={e => handleClientCodeChange(e.target.value)} className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Nombre Comercial</label>
                      <input type="text" value={formData.clientName} onChange={e => setFormData({...formData, clientName: e.target.value})} className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Observación de Bodega</label>
                    <textarea value={formData.pickupAddress} onChange={e => setFormData({...formData, pickupAddress: e.target.value})} className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal h-24" />
                  </div>
                </div>
              )}

              {currentStep === 'INVOICE' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Número Factura</label>
                      <input type="text" value={formData.invoiceNumber} onChange={e => setFormData({...formData, invoiceNumber: e.target.value.toUpperCase()})} className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal" />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Fecha Factura</label>
                      <input type="date" value={formData.invoiceDate} onChange={e => setFormData({...formData, invoiceDate: e.target.value})} className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal" />
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Foto de Factura</label>
                    <div onClick={() => invoicePhotoRef.current?.click()} className="h-32 bg-zinc-50 dark:bg-zinc-950 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-2xl flex flex-col items-center justify-center cursor-pointer hover:border-carbone-teal transition-all">
                      {formData.invoicePhoto ? <img src={formData.invoicePhoto} className="h-full object-contain p-2" alt="Factura" /> : <p className="text-[8px] font-black uppercase text-zinc-400">Capturar Factura</p>}
                    </div>
                    <input type="file" ref={invoicePhotoRef} onChange={handleInvoicePhoto} accept="image/*" className="hidden" />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Causal de Retorno</label>
                    <select value={formData.returnReason} onChange={e => setFormData({...formData, returnReason: e.target.value})} className="w-full px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal">
                      {reasons.map(r => <option key={r} value={r}>{r}</option>)}
                    </select>
                  </div>
                </div>
              )}

              {currentStep === 'PICKUP' && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    <label className="text-[9px] font-black text-zinc-400 uppercase tracking-widest">Ítems Recibidos</label>
                    {formData.items.map((item, idx) => (
                      <div key={idx} className="flex gap-3">
                        <input placeholder="Código..." type="text" value={item.code} onChange={e => {
                          const newItems = [...formData.items];
                          newItems[idx].code = e.target.value.toUpperCase();
                          setFormData({...formData, items: newItems});
                        }} className="flex-1 px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal" />
                        <input type="number" min="1" value={item.quantity} onChange={e => {
                          const newItems = [...formData.items];
                          newItems[idx].quantity = Number(e.target.value);
                          setFormData({...formData, items: newItems});
                        }} className="w-20 px-4 py-3 bg-zinc-50 dark:bg-zinc-950 border border-zinc-200 dark:border-zinc-800 rounded-xl font-black outline-none focus:border-carbone-teal text-center" />
                      </div>
                    ))}
                    <button type="button" onClick={() => setFormData({...formData, items: [...formData.items, { code: '', quantity: 1 }]})} className="w-full py-3 border-2 border-dashed border-zinc-200 dark:border-zinc-800 rounded-xl text-[10px] font-black uppercase text-zinc-400">+ Añadir Ítem</button>
                  </div>
                </div>
              )}
            </form>

            <footer className="p-8 border-t flex justify-between bg-zinc-50 dark:bg-zinc-950">
              {currentStep === 'CLIENT' && <button type="button" onClick={() => setCurrentStep('INVOICE')} className="ml-auto px-10 py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800">Siguiente</button>}
              {currentStep === 'INVOICE' && (
                <>
                  <button type="button" onClick={() => setCurrentStep('CLIENT')} className="px-10 py-4 text-zinc-400 font-black uppercase text-[10px]">Atrás</button>
                  <button type="button" onClick={() => setCurrentStep('PICKUP')} className="px-10 py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800">Siguiente</button>
                </>
              )}
              {currentStep === 'PICKUP' && (
                <>
                  <button type="button" onClick={() => setCurrentStep('INVOICE')} className="px-10 py-4 text-zinc-400 font-black uppercase text-[10px]">Atrás</button>
                  <button type="button" onClick={handleSubmit} className="px-10 py-4 bg-carbone-teal text-carbone-charcoal rounded-2xl font-black uppercase text-[10px] shadow-lg border-b-4 border-teal-800">Finalizar Registro</button>
                </>
              )}
            </footer>
          </div>
        </div>
      )}

      {selectedCaseForDetail && <CaseDetail request={selectedCaseForDetail} onClose={() => setSelectedCaseForDetail(null)} />}
    </div>
  );
};

export default AuxDespachoDashboard;
