
import React, { useState, useMemo } from 'react';
import { PickupRequest, PickupStatus } from '../types';
import { Badge } from './Badge';
import { CaseDetail } from './CaseDetail';
import { TECH_REASONS } from '../constants';

interface ServiceTechDashboardProps {
  requests: PickupRequest[];
  onConfirmReception: (id: string, workshopNumber: string) => void;
}

const ServiceTechDashboard: React.FC<ServiceTechDashboardProps> = ({ requests, onConfirmReception }) => {
  const [selectedCase, setSelectedCase] = useState<PickupRequest | null>(null);

  const workshopRequests = useMemo(() => {
    return requests.filter(r => 
      r.status === PickupStatus.IN_WORKSHOP && 
      TECH_REASONS.includes(r.returnReason)
    );
  }, [requests]);

  return (
    <div className="flex flex-col h-full bg-zinc-50 dark:bg-carbone-charcoal overflow-hidden">
      <header className="p-6 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <h1 className="text-2xl font-black italic tracking-tighter uppercase leading-none text-carbone-charcoal dark:text-white">Servicio Técnico</h1>
        <p className="text-[10px] text-orange-600 font-black uppercase tracking-[0.4em] italic mt-1">Recepción y Control de Garantías</p>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex items-center gap-2 mb-2">
           <div className="h-3 w-1 bg-orange-600 rounded-full"></div>
           <h2 className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] italic">Pendientes de Ingreso a Taller</h2>
        </div>

        {workshopRequests.length === 0 ? (
          <div className="py-20 text-center opacity-20">
             <p className="text-sm font-black uppercase tracking-widest italic text-carbone-charcoal dark:text-white">Sin equipos en tránsito hacia taller</p>
          </div>
        ) : (
          workshopRequests.map(req => (
            <div key={req.id} onClick={() => setSelectedCase(req)} className="bg-white dark:bg-zinc-900 p-5 rounded-[2rem] border border-zinc-200 dark:border-zinc-800 shadow-md cursor-pointer hover:border-orange-600 transition-all active:scale-[0.98]">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 pr-4 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black text-orange-600 bg-orange-600/10 px-2 py-0.5 rounded-lg border border-orange-600/20">{req.id}</span>
                    <Badge status={req.status} />
                  </div>
                  <h3 className="text-base font-black text-carbone-charcoal dark:text-white uppercase italic tracking-tighter leading-none mb-1">{req.clientName}</h3>
                  <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase">Motivo: {req.returnReason}</p>
                </div>
                <div className="bg-orange-50 dark:bg-orange-600/10 p-3 rounded-2xl text-orange-600">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                </div>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-orange-600 animate-pulse"></div>
                  <span className="text-[9px] font-black uppercase text-zinc-400">Esperando recepción física</span>
                </div>
                <span className="text-[10px] font-black uppercase text-carbone-charcoal dark:text-white italic">Ver Detalles</span>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedCase && (
        <CaseDetail 
          request={selectedCase} 
          onClose={() => setSelectedCase(null)}
          isServiceTech={true}
          onTechReceive={(workshopNumber) => {
            onConfirmReception(selectedCase.id, workshopNumber);
            setSelectedCase(null);
          }}
        />
      )}
    </div>
  );
};

export default ServiceTechDashboard;
