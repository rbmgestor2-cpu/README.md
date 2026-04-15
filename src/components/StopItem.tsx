import React from 'react';
import { Stop } from '../types';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { CheckCircle2, Circle, Phone, MessageSquare, MoreHorizontal, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'motion/react';

interface StopItemProps {
  stop: Stop;
  isActive: boolean;
  onClick: () => void;
  onStatusChange: (status: Stop['status']) => void;
}

export const StopItem: React.FC<StopItemProps> = ({ stop, isActive, onClick, onStatusChange }) => {
  const isCompleted = stop.status === 'completed';

  const handleWhatsApp = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!stop.phone) {
      alert("Telefone não disponível para este contato.");
      return;
    }
    
    // Clean phone number (remove non-digits)
    const cleanPhone = stop.phone.replace(/\D/g, '');
    // Add Brazil country code if not present (assuming Brazil based on previous context)
    const formattedPhone = cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
    
    const message = encodeURIComponent(`Olá ${stop.contactName || ''}, sou o motorista da Entregas Flash. Estou a caminho do seu endereço: ${stop.location.address}.`);
    window.open(`https://wa.me/${formattedPhone}?text=${message}`, '_blank');
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ duration: 0.2 }}
      onClick={onClick}
      className={cn(
        "relative p-4 rounded-3xl transition-all duration-300 cursor-pointer border",
        isActive 
          ? "bg-orange-50 border-orange-100 shadow-sm" 
          : "bg-white border-zinc-100 hover:border-zinc-200"
      )}
    >
      <div className="flex items-start gap-4">
        {/* Status Indicator */}
        <button 
          onClick={(e) => {
            e.stopPropagation();
            onStatusChange(isCompleted ? 'pending' : 'completed');
          }}
          className={cn(
            "mt-1 flex-shrink-0 transition-colors",
            isCompleted ? "text-zinc-400" : "text-orange-600"
          )}
        >
          {isCompleted ? (
            <CheckCircle2 size={26} className="fill-zinc-100" />
          ) : (
            <Circle size={26} strokeWidth={2.5} />
          )}
        </button>

        {/* Content */}
        <div className="flex-grow min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h3 className={cn(
              "font-bold text-lg truncate",
              isCompleted ? "text-zinc-400 line-through" : "text-zinc-900"
            )}>
              {stop.location.address}
            </h3>
            <span className="text-zinc-400">
              <MoreHorizontal size={20} />
            </span>
          </div>

          <div className="flex items-center gap-3 mt-1">
            <span className="text-zinc-500 font-semibold text-sm">
              #{stop.order + 1}
            </span>
            {stop.contactName && (
              <span className="text-zinc-400 text-sm truncate">
                • {stop.contactName}
              </span>
            )}
          </div>

          {isActive && !isCompleted && (
            <div className="flex gap-2 mt-4 animate-in fade-in slide-in-from-top-2 duration-300">
              <Button 
                size="sm" 
                variant="secondary" 
                className="rounded-xl bg-white border border-zinc-100 h-10 px-4 font-bold text-zinc-700"
                onClick={(e) => {
                  e.stopPropagation();
                  if (stop.phone) window.location.href = `tel:${stop.phone}`;
                }}
              >
                <Phone size={16} className="mr-2" /> Ligar
              </Button>
              <Button 
                size="sm" 
                variant="secondary" 
                className="rounded-xl bg-green-50 border border-green-100 h-10 px-4 font-bold text-green-700 hover:bg-green-100"
                onClick={handleWhatsApp}
              >
                <MessageSquare size={16} className="mr-2" /> WhatsApp
              </Button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}

