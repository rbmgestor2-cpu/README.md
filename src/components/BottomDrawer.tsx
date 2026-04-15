import React, { useState } from 'react';
import { Drawer } from 'vaul';
import { Stop } from '../types';
import { StopItem } from './StopItem';
import { ScrollArea } from './ui/scroll-area';
import { Button } from './ui/button';
import { toast } from 'sonner';
import { 
  Plus, Zap, Trash2, FileUp, Mic, Camera, Search, MoreVertical, 
  Share2, ArrowUpDown, Copy, Hash, Printer, X, Navigation,
  ChevronLeft, ChevronRight, PackageX, CheckCircle2, Phone,
  MessageSquare, Edit2, ArrowRightLeft, MapPin
} from 'lucide-react';
import { Sheet, SheetContent } from './ui/sheet';
import { AnimatePresence, motion } from 'motion/react';

interface BottomDrawerProps {
  stops: Stop[];
  activeStopId?: string;
  appState: 'setup' | 'importing' | 'confirming' | 'delivering';
  routeSummary: { distance: number; duration: number } | null;
  onStopClick: (stopId: string) => void;
  onStatusChange: (stopId: string, status: Stop['status']) => void;
  onOptimize: () => void;
  onAddStop: () => void;
  onClearAll: () => void;
  onImport: () => void;
  onVoice: () => void;
  onScan: () => void;
  onStartRoute: () => void;
  onConfirmRoute: () => void;
}

export default function BottomDrawer({
  stops,
  activeStopId,
  appState,
  routeSummary,
  onStopClick,
  onStatusChange,
  onOptimize,
  onAddStop,
  onClearAll,
  onImport,
  onVoice,
  onScan,
  onStartRoute,
  onConfirmRoute
}: BottomDrawerProps) {
  const activeStop = stops.find(s => s.id === activeStopId);
  const sortedStops = [...stops].sort((a, b) => a.order - b.order);
  const completedCount = stops.filter(s => s.status === 'completed').length;
  const pendingStops = stops.filter(s => s.status === 'pending');

  const handleNext = () => {
    const currentIndex = sortedStops.findIndex(s => s.id === activeStopId);
    const nextPending = sortedStops.slice(currentIndex + 1).find(s => s.status === 'pending');
    if (nextPending) {
      onStopClick(nextPending.id);
    } else {
      const firstPending = sortedStops.find(s => s.status === 'pending');
      if (firstPending) onStopClick(firstPending.id);
    }
  };

  const handlePrev = () => {
    const currentIndex = sortedStops.findIndex(s => s.id === activeStopId);
    const prevStop = sortedStops[currentIndex - 1];
    if (prevStop) onStopClick(prevStop.id);
  };

  const handleWhatsApp = () => {
    if (!activeStop || !activeStop.phone) {
      toast.error("Telefone não disponível.");
      return;
    }
    
    const cleanPhone = activeStop.phone.replace(/\D/g, '');
    const formattedPhone = cleanPhone.length <= 11 ? `55${cleanPhone}` : cleanPhone;
    const message = encodeURIComponent(`Olá ${activeStop.contactName || ''}, sou o motorista da Entregas Flash. Estou a caminho do seu endereço: ${activeStop.location.address}.`);
    window.open(`https://wa.me/${formattedPhone}?text=${message}`, '_blank');
  };

  return (
    <>
      <Drawer.Root open={true} modal={false} dismissible={false}>
        <Drawer.Portal>
          <Drawer.Content className="bg-white flex flex-col rounded-t-[40px] h-[45vh] fixed bottom-0 left-0 right-0 z-40 md:max-w-md md:mx-auto outline-none shadow-[0_-8px_30px_rgb(0,0,0,0.12)]">
            <div className="mx-auto w-12 h-1.5 flex-shrink-0 rounded-full bg-zinc-200 my-4" />
            
            <div className="flex flex-col h-full overflow-hidden px-6 pb-6">
              <AnimatePresence mode="wait">
                {appState === 'delivering' && activeStop ? (
                  <motion.div 
                    key="active-stop"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col h-full"
                  >
                    {/* Active Stop Header */}
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2">
                        <button onClick={handlePrev} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                          <ChevronLeft size={24} className="text-zinc-400" />
                        </button>
                        <span className="font-bold text-lg text-zinc-900">
                          {activeStop.order + 1} <span className="text-zinc-400 font-medium ml-1 truncate max-w-[150px] inline-block align-bottom">{activeStop.location.address}</span>
                        </span>
                        <button onClick={handleNext} className="p-2 hover:bg-zinc-100 rounded-full transition-colors">
                          <ChevronRight size={24} className="text-zinc-400" />
                        </button>
                      </div>
                      <button onClick={() => onStopClick('')} className="p-2 bg-zinc-100 hover:bg-zinc-200 rounded-full transition-colors">
                        <X size={20} className="text-zinc-600" />
                      </button>
                    </div>

                    <h2 className="text-2xl font-black text-zinc-900 mb-1 leading-tight truncate">
                      {activeStop.location.address}
                    </h2>
                    <div className="flex items-center gap-2 mb-6">
                      <div className="w-2.5 h-2.5 rounded-full bg-orange-600" />
                      <span className="text-zinc-500 font-bold text-sm">
                        {activeStop.order + 1}/{stops.length}, {new Date().getHours()}:{new Date().getMinutes().toString().padStart(2, '0')}
                      </span>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-5 gap-2 mb-6">
                      <Button className="flex flex-col h-20 rounded-2xl bg-orange-600 hover:bg-orange-700 shadow-lg shadow-orange-100 gap-1 border-none">
                        <Navigation size={24} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Navegar</span>
                      </Button>
                      <Button onClick={handleWhatsApp} variant="secondary" className="flex flex-col h-20 rounded-2xl bg-green-50 hover:bg-green-100 gap-1 border-none text-green-700">
                        <MessageSquare size={24} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">WhatsApp</span>
                      </Button>
                      <Button onClick={handleNext} variant="secondary" className="flex flex-col h-20 rounded-2xl bg-zinc-100 hover:bg-zinc-200 gap-1 border-none text-zinc-900">
                        <ArrowRightLeft size={24} className="rotate-90" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Próxima</span>
                      </Button>
                      <Button onClick={() => onStatusChange(activeStop.id, 'failed')} variant="secondary" className="flex flex-col h-20 rounded-2xl bg-zinc-100 hover:bg-zinc-200 gap-1 border-none text-zinc-900">
                        <PackageX size={24} />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Não entr...</span>
                      </Button>
                      <Button onClick={() => { onStatusChange(activeStop.id, 'completed'); handleNext(); }} variant="secondary" className="flex flex-col h-20 rounded-2xl bg-zinc-100 hover:bg-zinc-200 gap-1 border-none text-zinc-900">
                        <CheckCircle2 size={24} className="text-green-600" />
                        <span className="text-[10px] font-bold uppercase tracking-wider">Entregue</span>
                      </Button>
                    </div>

                    {/* Additional Info */}
                    <ScrollArea className="flex-grow pr-2">
                      <div className="space-y-1">
                        <MenuOptionItem icon={<MessageSquare size={20} />} label="Adicionar notas" />
                        <MenuOptionItem icon={<Hash size={20} />} label={activeStop.cep || "66070-260"} />
                        <MenuOptionItem icon={<span className="font-bold text-xs">ID</span>} label={`A${activeStop.order + 1} Originally ${activeStop.originallyOrder || activeStop.order + 1}th`} />
                        <MenuOptionItem icon={<Edit2 size={20} />} label="Editar parada" />
                      </div>
                    </ScrollArea>
                  </motion.div>
                ) : appState === 'confirming' ? (
                  <motion.div 
                    key="confirm-view"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col h-full"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <div>
                        <h2 className="text-2xl font-black text-zinc-900 leading-none">Confirmar Rota</h2>
                        <p className="text-zinc-400 font-bold text-sm mt-1">
                          {routeSummary ? `${Math.round(routeSummary.duration)}min • ${stops.length} paradas • ${routeSummary.distance.toFixed(1)} km` : `${stops.length} paradas`}
                        </p>
                      </div>
                      <Button variant="ghost" size="icon" onClick={() => onOptimize()} className="text-orange-600">
                        <Zap size={24} />
                      </Button>
                    </div>

                    <div className="bg-zinc-50 rounded-2xl p-4 mb-6">
                      <div className="flex items-center gap-3 mb-4">
                        <div className="w-10 h-10 bg-orange-100 rounded-full flex items-center justify-center text-orange-600">
                          <MapPin size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase">Ponto de partida</p>
                          <p className="font-bold text-zinc-900 truncate max-w-[200px]">Posição atual do GPS</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-zinc-200 rounded-full flex items-center justify-center text-zinc-600">
                          <Navigation size={20} />
                        </div>
                        <div>
                          <p className="text-xs font-bold text-zinc-400 uppercase">Primeira parada</p>
                          <p className="font-bold text-zinc-900 truncate max-w-[200px]">{stops[0]?.location.address}</p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-3 mt-auto">
                      <Button variant="outline" className="flex-grow h-16 rounded-2xl border-zinc-200 font-black text-lg" onClick={() => onConfirmRoute()}>
                        EDITAR
                      </Button>
                      <Button className="flex-[2] h-16 rounded-2xl bg-orange-600 hover:bg-orange-700 text-white font-black text-lg shadow-xl shadow-orange-100" onClick={onStartRoute}>
                        INICIAR ROTA
                      </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div 
                    key="list-view"
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -20 }}
                    className="flex flex-col h-full"
                  >
                    {/* Main Header */}
                    <div className="flex items-center justify-between mb-6">
                      <div className="flex items-center gap-3">
                        <div className="bg-orange-600 p-2.5 rounded-2xl shadow-lg shadow-orange-100">
                          <Zap size={24} className="text-white fill-white" />
                        </div>
                        <div>
                          <h2 className="text-2xl font-black text-zinc-900 leading-none">Criar Rota</h2>
                          <p className="text-zinc-400 font-bold text-sm mt-1">
                            {pendingStops.length} paradas restantes • {completedCount} concluídas
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Quick Actions */}
                    <div className="grid grid-cols-4 gap-3 mb-8">
                      <QuickActionItem icon={<Plus size={24} />} label="Parada" onClick={onAddStop} />
                      <QuickActionItem icon={<Mic size={24} />} label="Voz" onClick={onVoice} />
                      <QuickActionItem icon={<Camera size={24} />} label="Scanner" onClick={onScan} />
                      <QuickActionItem icon={<FileUp size={24} />} label="Planilha" onClick={onImport} />
                    </div>

                    {/* Optimize/Confirm Button */}
                    {pendingStops.length > 1 && (
                      <Button 
                        onClick={() => { onOptimize(); onConfirmRoute(); }}
                        className="w-full h-16 rounded-2xl bg-zinc-900 hover:bg-zinc-800 text-white font-black text-lg shadow-xl mb-8 border-none"
                      >
                        OTIMIZAR E CONFIRMAR
                      </Button>
                    )}

                    {/* Additional Options merged into main view */}
                    <div className="grid grid-cols-2 gap-2 mb-8">
                      <Button variant="outline" className="h-12 rounded-xl border-zinc-200 text-zinc-600 font-bold text-xs gap-2" onClick={onImport}>
                        <FileUp size={18} />
                        PLANILHA
                      </Button>
                      <Button variant="outline" className="h-12 rounded-xl border-red-100 text-red-600 font-bold text-xs gap-2 hover:bg-red-50" onClick={onClearAll}>
                        <Trash2 size={18} />
                        LIMPAR TUDO
                      </Button>
                    </div>

                    {/* Stops List */}
                    <ScrollArea className="flex-grow pr-2">
                      <div className="space-y-3">
                        {stops.length === 0 ? (
                          <div className="flex flex-col items-center justify-center py-10 text-zinc-400">
                            <div className="w-20 h-20 bg-zinc-50 rounded-full flex items-center justify-center mb-4">
                              <Navigation size={32} />
                            </div>
                            <p className="font-bold">Nenhuma parada adicionada</p>
                            <p className="text-sm">Adicione paradas para começar sua rota</p>
                          </div>
                        ) : (
                          sortedStops.map((stop) => (
                            <StopItem 
                              key={stop.id} 
                              stop={stop} 
                              isActive={stop.id === activeStopId}
                              onClick={() => onStopClick(stop.id)}
                              onStatusChange={(status) => onStatusChange(stop.id, status)}
                            />
                          ))
                        )}
                      </div>
                    </ScrollArea>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </Drawer.Content>
        </Drawer.Portal>
      </Drawer.Root>
    </>
  );
}

function QuickActionItem({ icon, label, onClick }: { icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button className="flex flex-col items-center gap-2 group" onClick={onClick}>
      <div className="w-14 h-14 rounded-2xl bg-zinc-50 flex items-center justify-center text-zinc-600 group-hover:bg-zinc-100 group-hover:text-orange-600 transition-all active:scale-95">
        {icon}
      </div>
      <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider group-hover:text-zinc-600">{label}</span>
    </button>
  );
}

function MenuOptionItem({ icon, label, onClick, isDestructive }: { icon: React.ReactNode, label: string, onClick?: () => void, isDestructive?: boolean }) {
  return (
    <button 
      className={`w-full flex items-center gap-4 p-4 rounded-2xl hover:bg-zinc-50 active:bg-zinc-100 transition-colors text-left group ${isDestructive ? 'text-red-600' : 'text-zinc-900'}`}
      onClick={onClick}
    >
      <div className={`${isDestructive ? 'text-red-500' : 'text-zinc-400 group-hover:text-zinc-900'}`}>
        {icon}
      </div>
      <span className="text-lg font-bold flex-grow">{label}</span>
      <ChevronRight size={18} className="text-zinc-300" />
    </button>
  );
}

