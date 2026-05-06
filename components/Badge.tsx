
import React from 'react';
import { PickupStatus } from '../types';

interface BadgeProps {
  status: PickupStatus;
}

export const Badge: React.FC<BadgeProps> = ({ status }) => {
  const getStyles = () => {
    switch (status) {
      case PickupStatus.PENDING_INVOICE:
        return 'bg-rose-100 text-rose-900 border-rose-300';
      case PickupStatus.PENDING_APPROVAL: 
        return 'bg-amber-100 text-amber-900 border-amber-300';
      case PickupStatus.REJECTED: 
        return 'bg-red-100 text-red-900 border-red-300';
      case PickupStatus.PENDING_ASSIGNMENT: 
        return 'bg-carbone-teal/20 text-teal-950 border-carbone-teal/40';
      case PickupStatus.ASSIGNED: 
        return 'bg-blue-100 text-blue-900 border-blue-300';
      case PickupStatus.PICKED_UP: 
        return 'bg-purple-100 text-purple-900 border-purple-300';
      case PickupStatus.FAILED_PICKUP:
        return 'bg-rose-200 text-rose-900 border-rose-400 animate-pulse';
      case PickupStatus.IN_WORKSHOP:
        return 'bg-orange-100 text-orange-900 border-orange-300';
      case PickupStatus.VALIDATED: 
        return 'bg-emerald-100 text-emerald-900 border-emerald-300';
      case PickupStatus.PENDING_CASHIER:
        return 'bg-teal-600 text-white border-teal-700';
      case PickupStatus.READY_TO_CLOSE:
        return 'bg-indigo-600 text-white border-indigo-700 shadow-indigo-500/20';
      case PickupStatus.CLOSED: 
        return 'bg-zinc-800 text-white border-zinc-900';
      default: 
        return 'bg-slate-200 text-slate-800 border-slate-300';
    }
  };

  return (
    <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border shadow-sm inline-flex items-center justify-center whitespace-nowrap ${getStyles()}`}>
      {status}
    </span>
  );
};
