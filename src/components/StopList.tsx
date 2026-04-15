import React from 'react';
import { Stop } from '../types';
import { StopItem } from './StopItem';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';
import { Plus, Zap, Trash2 } from 'lucide-react';
import { AnimatePresence } from 'motion/react';

interface StopListProps {
  stops: Stop[];
  activeStopId?: string;
  onStopClick: (stopId: string) => void;
  onStatusChange: (stopId: string, status: Stop['status']) => void;
  onOptimize: () => void;
  onAddStop: () => void;
  onClearAll: () => void;
}

export default function StopList({
  stops,
  activeStopId,
  onStopClick,
  onStatusChange,
  onOptimize,
  onAddStop,
  onClearAll
}: StopListProps) {
  const sortedStops = [...stops].sort((a, b) => a.order - b.order);

  return (
    <div className="flex flex-col h-full bg-background border-r border-border">
      <div className="p-4 border-bottom border-border flex items-center justify-between bg-white/50 backdrop-blur-sm sticky top-0 z-10">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Minha Rota</h2>
          <p className="text-xs text-muted-foreground">{stops.length} paradas no total</p>
        </div>
        <div className="flex gap-2">
          <Button size="icon" variant="outline" onClick={onClearAll} title="Limpar tudo">
            <Trash2 size={18} className="text-destructive" />
          </Button>
          <Button size="icon" onClick={onAddStop} title="Adicionar parada">
            <Plus size={18} />
          </Button>
        </div>
      </div>

      <div className="px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar">
        <Button 
          variant="secondary" 
          size="sm" 
          className="flex-shrink-0 bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200"
          onClick={onOptimize}
          disabled={stops.length < 2}
        >
          <Zap size={14} className="mr-1.5 fill-current" />
          Otimizar Rota
        </Button>
      </div>

      <ScrollArea className="flex-grow px-4 pb-4">
        <div className="space-y-3 mt-2">
          <AnimatePresence mode="popLayout">
            {sortedStops.map((stop) => (
              <StopItem
                key={stop.id}
                stop={stop}
                isActive={stop.id === activeStopId}
                onClick={() => onStopClick(stop.id)}
                onStatusChange={(status) => onStatusChange(stop.id, status)}
              />
            ))}
          </AnimatePresence>
          
          {stops.length === 0 && (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center mb-4">
                <Plus size={24} className="text-muted-foreground" />
              </div>
              <h3 className="font-medium">Nenhuma parada adicionada</h3>
              <p className="text-sm text-muted-foreground mt-1 max-w-[200px]">
                Adicione endereços para começar a planejar sua rota.
              </p>
              <Button variant="outline" className="mt-4" onClick={onAddStop}>
                Adicionar Primeira Parada
              </Button>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
