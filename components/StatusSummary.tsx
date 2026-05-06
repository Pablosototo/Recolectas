
import React from 'react';
import { PickupStatus } from '../types';

interface StatusSummaryProps {
  counts: Record<PickupStatus, number>;
  escalatedCount?: number;
  onSelect: (status: PickupStatus | 'ALL' | 'ESCALATED') => void;
  selectedStatus?: PickupStatus | 'ALL' | 'ESCALATED';
  variant?: 'grid' | 'horizontal';
}

export const StatusSummary: React.FC<StatusSummaryProps> = ({ counts, escalatedCount = 0, onSelect, selectedStatus, variant = 'grid' }) => {
  const statuses = Object.values(PickupStatus);
  const total = (Object.values(counts) as number[]).reduce((a, b) => a + b, 0);

  const getStatusConfig = (status: string) => {
    switch (status) {
      case PickupStatus.PENDING_APPROVAL: return { color: 'border-amber-400 text-amber-700 dark:text-amber-500 bg-amber-50 dark:bg-amber-500/10', label: 'Por Aprobar' };
      case PickupStatus.REJECTED: return { color: 'border-carbone-red text-red-700 dark:text-red-500 bg-red-50 dark:bg-red-500/10', label: 'Rechazadas' };
      case PickupStatus.PENDING_ASSIGNMENT: return { color: 'border-carbone-teal text-teal-700 dark:text-teal-500 bg-teal-50 dark:bg-teal-500/10', label: 'Por Asignar' };
      case PickupStatus.ASSIGNED: return { color: 'border-indigo-400 text-indigo-700 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-400/10', label: 'En Ruta' };
      case PickupStatus.PICKED_UP: return { color: 'border-purple-400 text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-400/10', label: 'Recolectado' };
      case PickupStatus.VALIDATED: return { color: 'border-emerald-400 text-emerald-700 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-400/10', label: 'Validados' };
      case PickupStatus.PENDING_CASHIER: return { color: 'border-teal-600 text-teal-600 dark:text-teal-400 bg-teal-50 dark:bg-teal-400/10', label: 'En Caja' };
      case PickupStatus.CLOSED: return { color: 'border-zinc-400 text-zinc-600 dark:text-zinc-400 bg-zinc-100 dark:bg-zinc-800', label: 'Cerrados' };
      default: return { color: 'border-zinc-300 text-zinc-600 bg-white dark:bg-zinc-900', label: status };
    }
  };

  if (variant === 'horizontal') {
    return (
      <div className="flex gap-3 overflow-x-auto pb-4 px-2 scrollbar-hide">
        <button
          onClick={() => onSelect('ALL')}
          className={`shrink-0 px-5 py-2.5 rounded-2xl border-2 transition-all flex items-center gap-3 font-black shadow-sm ${
            selectedStatus === 'ALL' 
            ? 'bg-carbone-charcoal dark:bg-carbone-teal border-carbone-teal dark:border-white text-white dark:text-carbone-charcoal shadow-lg scale-105' 
            : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-carbone-charcoal dark:text-white'
          }`}
        >
          <span className="text-sm">{total}</span>
          <span className="text-[10px] uppercase tracking-widest">Todos</span>
        </button>

        {escalatedCount > 0 && (
          <button
            onClick={() => onSelect('ESCALATED')}
            className={`shrink-0 px-5 py-2.5 rounded-2xl border-2 transition-all flex items-center gap-3 font-black shadow-sm animate-pulse ${
              selectedStatus === 'ESCALATED' 
              ? 'bg-red-600 border-red-400 text-white shadow-lg scale-105' 
              : 'bg-red-50 dark:bg-red-900/20 border-red-500 text-red-600'
            }`}
          >
            <span className="text-sm">{escalatedCount}</span>
            <span className="text-[10px] uppercase tracking-widest italic">Escalados</span>
          </button>
        )}

        {statuses.map((status) => {
          const config = getStatusConfig(status);
          const isActive = selectedStatus === status;
          return (
            <button
              key={status}
              onClick={() => onSelect(status)}
              className={`shrink-0 px-5 py-2.5 rounded-2xl border-2 transition-all flex items-center gap-3 font-black shadow-sm ${
                isActive 
                ? 'bg-carbone-charcoal dark:bg-carbone-teal border-carbone-teal dark:border-white text-white dark:text-carbone-charcoal shadow-lg scale-105' 
                : `${config.color} border-opacity-50`
              }`}
            >
              <span className="text-sm">{counts[status] || 0}</span>
              <span className="text-[10px] uppercase tracking-tighter whitespace-nowrap">{config.label}</span>
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 lg:grid-cols-4 gap-4 w-full px-2">
      <button
        onClick={() => onSelect('ALL')}
        className={`group relative border-2 py-2 px-3 rounded-[1.8rem] flex flex-col items-center justify-center aspect-[1.6/1] transition-all ${
          selectedStatus === 'ALL' 
          ? 'bg-carbone-charcoal dark:bg-carbone-teal border-carbone-teal dark:border-white text-white dark:text-carbone-charcoal shadow-2xl scale-105 z-10' 
          : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 text-carbone-charcoal dark:text-white shadow-lg'
        }`}
      >
        <span className="text-xl font-black leading-none mb-0.5">{total}</span>
        <span className="text-[8px] font-black uppercase tracking-widest text-center opacity-80">Todos</span>
      </button>

      {escalatedCount > 0 && (
        <button
          onClick={() => onSelect('ESCALATED')}
          className={`group relative border-2 py-2 px-3 rounded-[1.8rem] flex flex-col items-center justify-center aspect-[1.6/1] transition-all animate-pulse ${
            selectedStatus === 'ESCALATED' 
            ? 'bg-red-600 border-red-400 text-white shadow-2xl scale-105 z-10' 
            : 'bg-red-50 dark:bg-red-900/20 border-red-500 text-red-600 shadow-lg'
          }`}
        >
          <span className="text-xl font-black leading-none mb-0.5">{escalatedCount}</span>
          <span className="text-[8px] font-black uppercase tracking-widest text-center italic opacity-80 leading-none">Escalados</span>
        </button>
      )}

      {statuses.map((status) => {
        const config = getStatusConfig(status);
        const isActive = selectedStatus === status;
        return (
          <button
            key={status}
            onClick={() => onSelect(status)}
            className={`relative border-2 py-2 px-3 rounded-[1.8rem] flex flex-col items-center justify-center aspect-[1.6/1] transition-all ${
              isActive 
              ? 'bg-carbone-charcoal dark:bg-carbone-teal border-carbone-teal dark:border-white text-white dark:text-carbone-charcoal shadow-2xl scale-105 z-10' 
              : `${config.color} shadow-lg border-opacity-50`
            }`}
          >
            <span className="text-lg font-black leading-none mb-0.5">{counts[status] || 0}</span>
            <span className="text-[7.5px] font-black uppercase text-center leading-none tracking-tighter opacity-90">
              {config.label}
            </span>
          </button>
        );
      })}
    </div>
  );
};
