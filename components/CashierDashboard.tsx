
import React, { useState, useMemo } from 'react';
import { User, PickupRequest, PickupStatus } from '../types';
import { Badge } from './Badge';
import { CaseDetail } from './CaseDetail';

interface CashierDashboardProps {
  user: User;
  requests: PickupRequest[];
  onProcessCreditNote: (id: string, obs: string, solution: string, creditNote: string, creditNoteNumber: string) => void;
}

export const CashierDashboard: React.FC<CashierDashboardProps> = ({ user, requests, onProcessCreditNote }) => {
  const [selectedCase, setSelectedCase] = useState<PickupRequest | null>(null);

  const myTasks = useMemo(() => {
    return requests.filter(r => r.status === PickupStatus.PENDING_CASHIER && r.cashierId === user.id);
  }, [requests, user.id]);

  return (
    <div className="flex flex-col h-full bg-zinc-50 dark:bg-carbone-charcoal overflow-hidden">
      <header className="p-6 bg-white dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shrink-0">
        <h1 className="text-2xl font-black italic tracking-tighter uppercase leading-none text-carbone-charcoal dark:text-white">Panel de Caja</h1>
        <p className="text-[10px] text-carbone-teal font-black uppercase tracking-[0.4em] italic mt-1">Notas de Crédito y Facturación</p>
      </header>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        <div className="flex items-center gap-2 mb-2">
           <div className="h-3 w-1 bg-carbone-teal rounded-full"></div>
           <h2 className="text-[9px] font-black text-zinc-500 uppercase tracking-[0.3em] italic">Casos Asignados para Nota de Crédito</h2>
        </div>

        {myTasks.length === 0 ? (
          <div className="py-20 text-center opacity-20">
             <p className="text-sm font-black uppercase tracking-widest italic text-carbone-charcoal dark:text-white">No tienes notas de crédito pendientes</p>
          </div>
        ) : (
          myTasks.map(req => (
            <div key={req.id} onClick={() => setSelectedCase(req)} className="bg-white dark:bg-zinc-900 p-5 rounded-[2rem] border border-zinc-200 dark:border-zinc-800 shadow-md cursor-pointer hover:border-carbone-teal transition-all active:scale-[0.98]">
              <div className="flex justify-between items-start mb-3">
                <div className="flex-1 pr-4 min-w-0">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-[10px] font-black text-carbone-teal bg-carbone-teal/10 px-2 py-0.5 rounded-lg border border-carbone-teal/20">{req.id}</span>
                    <Badge status={req.status} />
                  </div>
                  <h3 className="text-base font-black text-carbone-charcoal dark:text-white uppercase italic tracking-tighter leading-none mb-1">{req.clientName}</h3>
                  <p className="text-[10px] font-bold text-zinc-400 dark:text-zinc-500 uppercase truncate">Factura Orig: {req.invoiceNumber}</p>
                </div>
                <div className="bg-teal-50 dark:bg-teal-900/20 p-3 rounded-2xl text-carbone-teal border border-carbone-teal/20">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                </div>
              </div>
              <div className="bg-zinc-50 dark:bg-zinc-950 p-3 rounded-xl border border-zinc-100 dark:border-zinc-800 flex items-center justify-between">
                <p className="text-[9px] font-black uppercase text-zinc-400 italic">Pendiente desde: {new Date(req.createdAt).toLocaleDateString()}</p>
                <span className="text-[10px] font-black uppercase text-carbone-teal italic underline">Procesar Ahora</span>
              </div>
            </div>
          ))
        )}
      </div>

      {selectedCase && (
        <CaseDetail 
          request={selectedCase} 
          onClose={() => setSelectedCase(null)}
          isCashier={true}
          users={[]} // No necesita lista de usuarios aquí
          onFinalClose={(obs, solution, creditNote, creditNoteNumber) => {
            onProcessCreditNote(selectedCase.id, obs, solution, creditNote || '', creditNoteNumber || '');
            setSelectedCase(null);
          }}
        />
      )}
    </div>
  );
};
