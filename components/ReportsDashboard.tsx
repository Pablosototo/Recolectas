
import React, { useMemo, useState } from 'react';
import { PickupRequest, PickupStatus } from '../types';

interface ReportsDashboardProps {
  requests: PickupRequest[];
}

type Period = 'WEEKLY' | 'MONTHLY' | 'QUARTERLY' | 'ANNUAL';

interface AvgTimes {
  approval: string;
  assignment: string;
  collection: string;
  inspection: string;
  nc: string;
  closing: string;
  totalCycle: string;
}

export const ReportsDashboard: React.FC<ReportsDashboardProps> = ({ requests }) => {
  const [period, setPeriod] = useState<Period>('MONTHLY');

  const stats = useMemo(() => {
    const now = new Date();
    
    // Filtrar solicitudes por periodo basado en createdAt
    const filteredByPeriod = requests.filter(r => {
      const createdDate = new Date(r.createdAt);
      const diffDays = (now.getTime() - createdDate.getTime()) / (1000 * 3600 * 24);
      
      if (period === 'WEEKLY') return diffDays <= 7;
      if (period === 'MONTHLY') return diffDays <= 30;
      if (period === 'QUARTERLY') return diffDays <= 90;
      if (period === 'ANNUAL') return diffDays <= 365;
      return true;
    });

    const totalRequests = filteredByPeriod.length || 1;

    // --- CÁLCULO DE TIEMPOS PROMEDIO ---
    const getDiffHours = (start?: string, end?: string) => {
      if (!start || !end) return null;
      return (new Date(end).getTime() - new Date(start).getTime()) / (1000 * 3600);
    };

    const getAvgString = (diffs: number[]) => {
      if (diffs.length === 0) return 'N/A';
      const avg = diffs.reduce((a, b) => a + b, 0) / diffs.length;
      if (avg >= 24) return `${(avg / 24).toFixed(1)}d`;
      return `${avg.toFixed(1)}h`;
    };

    const diffsApproval = filteredByPeriod.map(r => getDiffHours(r.createdAt, r.approvedAt)).filter(d => d !== null) as number[];
    const diffsAssignment = filteredByPeriod.map(r => getDiffHours(r.approvedAt, r.assignedAt)).filter(d => d !== null) as number[];
    const diffsCollection = filteredByPeriod.map(r => getDiffHours(r.assignedAt, r.pickedUpAt)).filter(d => d !== null) as number[];
    const diffsInspection = filteredByPeriod.map(r => getDiffHours(r.pickedUpAt, r.validatedAt)).filter(d => d !== null) as number[];
    const diffsNC = filteredByPeriod.map(r => getDiffHours(r.validatedAt, r.cashierProcessedAt)).filter(d => d !== null) as number[];
    const diffsClosing = filteredByPeriod.map(r => getDiffHours(r.cashierProcessedAt, r.closedAt)).filter(d => d !== null) as number[];
    const diffsTotal = filteredByPeriod.map(r => getDiffHours(r.createdAt, r.closedAt)).filter(d => d !== null) as number[];

    const avgTimes: AvgTimes = {
      approval: getAvgString(diffsApproval),
      assignment: getAvgString(diffsAssignment),
      collection: getAvgString(diffsCollection),
      inspection: getAvgString(diffsInspection),
      nc: getAvgString(diffsNC),
      closing: getAvgString(diffsClosing),
      totalCycle: getAvgString(diffsTotal)
    };

    // --- LOGICA RANKING CLIENTES TOP 5 + OTROS ---
    const clientMap: Record<string, number> = {};
    filteredByPeriod.forEach(r => {
      clientMap[r.clientName] = (clientMap[r.clientName] || 0) + 1;
    });

    const sortedEntries = Object.entries(clientMap).sort((a, b) => b[1] - a[1]);
    const top5Entries = sortedEntries.slice(0, 5);
    const remainingEntries = sortedEntries.slice(5);
    const othersCount = remainingEntries.reduce((acc, curr) => acc + curr[1], 0);
    
    const topClients = top5Entries.map(([name, count]) => ({
      name,
      count,
      percent: (count / totalRequests) * 100
    }));

    if (othersCount > 0) {
      topClients.push({
        name: 'Otros',
        count: othersCount,
        percent: (othersCount / totalRequests) * 100
      });
    }

    // --- DISTRIBUCIÓN POR CAUSAL ---
    const reasonMap: Record<string, number> = {};
    filteredByPeriod.forEach(r => {
      reasonMap[r.returnReason] = (reasonMap[r.returnReason] || 0) + 1;
    });
    const reasonEntries = Object.entries(reasonMap).sort((a, b) => a[0].localeCompare(b[0]));
    const totalReasons = filteredByPeriod.length || 1;

    // --- GRÁFICA VOLUMEN ---
    const labels = period === 'WEEKLY' ? ['S-5', 'S-4', 'S-3', 'S-2', 'S-1', 'ACTUAL'] 
                 : period === 'MONTHLY' ? ['JUL', 'AGO', 'SEP', 'OCT', 'NOV', 'DIC']
                 : period === 'QUARTERLY' ? ['23-Q3', '23-Q4', '24-Q1', '24-Q2', '24-Q3', '24-Q4']
                 : ['2019', '2020', '2021', '2022', '2023', '2024'];

    const historyData = [12, 19, 15, 22, 30, filteredByPeriod.length];
    const maxVal = Math.max(...historyData, 10);

    return { topClients, reasonEntries, totalReasons, labels, historyData, maxVal, avgTimes };
  }, [requests, period]);

  return (
    <div className="h-full flex flex-col overflow-hidden bg-zinc-50 dark:bg-carbone-charcoal animate-in fade-in duration-500">
      
      <header className="shrink-0 p-5 bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-200 dark:border-zinc-800 shadow-sm z-20">
        <div className="max-w-[1850px] mx-auto flex flex-col xl:flex-row items-center gap-6">
          
          <div className="flex bg-white dark:bg-zinc-950 p-1 rounded-2xl border border-zinc-200 dark:border-zinc-800 shrink-0 shadow-inner">
            {(['WEEKLY', 'MONTHLY', 'QUARTERLY', 'ANNUAL'] as Period[]).map(p => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`px-4 py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                  period === p ? 'bg-carbone-teal text-carbone-charcoal shadow-md scale-105' : 'text-zinc-400 hover:text-zinc-600 dark:hover:text-white'
                }`}
              >
                {p === 'WEEKLY' ? 'Sem' : p === 'MONTHLY' ? 'Mes' : p === 'QUARTERLY' ? 'Trim' : 'Año'}
              </button>
            ))}
          </div>

          <div className="flex-1 grid grid-cols-4 md:grid-cols-6 gap-2 w-full">
            {[
              { label: 'Aprobación', val: stats.avgTimes.approval },
              { label: 'Asignación', val: stats.avgTimes.assignment },
              { label: 'Recolecta', val: stats.avgTimes.collection },
              { label: 'Inspección', val: stats.avgTimes.inspection },
              { label: 'Emisión NC', val: stats.avgTimes.nc },
              { label: 'Cierre', val: stats.avgTimes.closing },
            ].map((kpi, i) => (
              <div key={i} className="bg-white dark:bg-zinc-800/40 p-2.5 rounded-xl border border-zinc-200 dark:border-zinc-800 text-center flex flex-col justify-center">
                <span className="text-[7px] font-black text-zinc-400 dark:text-zinc-500 uppercase tracking-tighter leading-none mb-1">{kpi.label}</span>
                <span className="text-[11px] font-black italic text-carbone-teal leading-none">{kpi.val}</span>
              </div>
            ))}
          </div>

          <div className="shrink-0 px-8 py-3 bg-carbone-teal rounded-2xl flex flex-col items-center justify-center border-b-4 border-teal-800 shadow-xl ring-2 ring-white/10">
             <span className="text-[8px] font-black uppercase text-teal-900 tracking-[0.25em] leading-none mb-1.5">Ciclo Total Promedio</span>
             <span className="text-xl font-black italic text-carbone-charcoal leading-none tracking-tighter">{stats.avgTimes.totalCycle}</span>
          </div>

          <div className="flex gap-2">
            <button onClick={() => window.print()} className="p-3 bg-white dark:bg-zinc-800 text-zinc-400 dark:text-zinc-300 rounded-xl hover:bg-carbone-teal hover:text-white transition-all active:scale-95 border border-zinc-200 dark:border-zinc-800 shadow-sm">
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" /></svg>
            </button>
          </div>
        </div>
      </header>

      <div className="flex-1 overflow-hidden p-6 gap-6 grid grid-cols-1 lg:grid-cols-3 max-w-[1850px] mx-auto w-full">
        <div className="bg-white dark:bg-zinc-950 rounded-[2.5rem] border border-zinc-200 dark:border-zinc-800 p-8 shadow-xl flex flex-col h-full overflow-hidden">
          <div className="shrink-0 mb-8 border-b border-zinc-100 dark:border-zinc-900 pb-4">
            <h3 className="text-lg font-black italic uppercase text-carbone-charcoal dark:text-white leading-tight">Volumen en Periodo</h3>
          </div>
          <div className="flex-1 flex items-end justify-between gap-4 px-2 pb-4">
            {stats.labels.map((label, i) => {
              const height = (stats.historyData[i] / stats.maxVal) * 100;
              const isActual = i === 5;
              const value = stats.historyData[i];
              return (
                <div key={i} className="flex-1 flex flex-col items-center group h-full justify-end">
                  <div className="relative w-full flex justify-center items-end h-full">
                    <div 
                      className={`w-full max-w-[55px] rounded-t-2xl transition-all duration-700 shadow-2xl flex flex-col items-center justify-start pt-3 overflow-hidden ${isActual ? 'bg-carbone-teal' : 'bg-zinc-200 dark:bg-zinc-800 hover:bg-zinc-300 dark:hover:bg-zinc-700'}`}
                      style={{ height: `${Math.max(height, 8)}%` }}
                    >
                      <span className={`text-[11px] font-black italic leading-none ${isActual ? 'text-carbone-charcoal' : 'text-zinc-500 dark:text-zinc-400'}`}>
                        {value}
                      </span>
                    </div>
                  </div>
                  <span className="mt-5 text-[8px] font-black uppercase text-zinc-500 dark:text-zinc-400 tracking-tighter text-center">{label}</span>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-950 rounded-[2.5rem] border border-zinc-200 dark:border-zinc-800 p-8 shadow-xl flex flex-col h-full overflow-hidden">
          <div className="shrink-0 mb-6 border-b border-zinc-100 dark:border-zinc-900 pb-4">
            <h3 className="text-lg font-black italic uppercase text-carbone-charcoal dark:text-white leading-tight">Causales ({period})</h3>
          </div>
          <div className="flex-1 flex flex-col justify-between py-1">
            {stats.reasonEntries.map(([reason, count], idx) => (
              <div key={idx} className="flex flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <span className="w-[30%] text-[7.5px] font-black uppercase italic tracking-tighter text-zinc-500 dark:text-zinc-400 truncate">
                    {reason}
                  </span>
                  <div className="flex-1 h-2 bg-zinc-100 dark:bg-zinc-900 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-800 shadow-inner">
                    <div 
                      className={`h-full rounded-full transition-all duration-1000 ${idx % 2 === 0 ? 'bg-carbone-teal shadow-[0_0_8px_rgba(47,185,188,0.3)]' : 'bg-zinc-400 dark:bg-zinc-600'}`} 
                      style={{ width: `${(count / stats.totalReasons) * 100}%` }}
                    ></div>
                  </div>
                  <div className="w-12 flex flex-col items-end shrink-0">
                    <span className="text-[9px] font-black text-carbone-charcoal dark:text-white leading-none">{count}</span>
                    <span className="text-[6.5px] text-carbone-teal font-bold leading-none mt-0.5">{((count/stats.totalReasons)*100).toFixed(0)}%</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-zinc-950 rounded-[2.5rem] border border-zinc-200 dark:border-zinc-800 p-8 shadow-xl flex flex-col h-full overflow-hidden">
          <div className="shrink-0 mb-8 border-b border-zinc-100 dark:border-zinc-900 pb-4">
            <h3 className="text-lg font-black italic uppercase text-carbone-charcoal dark:text-white leading-tight">Top Clientes ({period})</h3>
          </div>
          <div className="flex-1 flex flex-col justify-between">
            {stats.topClients.map((client, idx) => {
              const isOther = client.name === 'Otros';
              return (
                <div key={idx} className={`flex items-center justify-between p-3.5 rounded-2xl border transition-all ${isOther ? 'bg-zinc-100/50 dark:bg-zinc-800/20 border-zinc-200 border-dashed opacity-80' : 'bg-zinc-50 dark:bg-zinc-900/50 border-zinc-100 dark:border-zinc-800 hover:border-carbone-teal shadow-sm'}`}>
                  <div className="flex items-center gap-4 min-w-0">
                    <span className={`w-8 h-8 shrink-0 rounded-xl flex items-center justify-center text-[11px] font-black italic transition-all ${isOther ? 'bg-zinc-400 text-white' : idx < 3 ? 'bg-carbone-teal text-carbone-charcoal shadow-lg' : 'bg-zinc-200 dark:bg-zinc-800 text-zinc-500'}`}>
                      {isOther ? '...' : idx + 1}
                    </span>
                    <p className="text-[10px] font-black uppercase italic text-carbone-charcoal dark:text-white truncate leading-none">{client.name}</p>
                  </div>
                  <div className="shrink-0 ml-4 text-right flex items-center gap-3">
                     <div className="flex flex-col items-end">
                       <span className="text-lg font-black italic text-carbone-charcoal dark:text-white leading-none">{client.count}</span>
                       <p className="text-[7px] font-black text-zinc-400 uppercase leading-none mt-1">Casos</p>
                     </div>
                     <div className="w-px h-6 bg-zinc-200 dark:bg-zinc-800"></div>
                     <div className="flex flex-col items-start w-8">
                        <span className="text-[10px] font-black italic text-carbone-teal leading-none">{client.percent.toFixed(0)}%</span>
                        <p className="text-[7px] font-bold text-zinc-400 leading-none mt-1">CUOTA</p>
                     </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
