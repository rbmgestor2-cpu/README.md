import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from './ui/sheet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Calendar, ChevronRight, RotateCcw, X } from 'lucide-react';
import { Checkbox } from './ui/checkbox';

interface CreateRouteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (data: { name: string; date: string; reuseStops: boolean }) => void;
}

export default function CreateRouteDialog({ isOpen, onClose, onConfirm }: CreateRouteDialogProps) {
  const [name, setName] = useState('');
  const [selectedDate, setSelectedDate] = useState('today');
  const [reuseStops, setReuseStops] = useState(false);

  const handleSubmit = () => {
    onConfirm({ name, date: selectedDate, reuseStops });
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[90%] rounded-t-[32px] p-0 overflow-hidden">
        <div className="p-6 h-full flex flex-col">
          <SheetHeader className="flex flex-row items-center gap-2 p-0 mb-8">
            <button onClick={onClose} className="p-2 -ml-2 text-zinc-400">
              <X size={24} />
            </button>
            <SheetTitle className="text-2xl font-bold">Criar rota</SheetTitle>
            <SheetDescription className="sr-only">
              Configure os detalhes da sua nova rota de entregas.
            </SheetDescription>
          </SheetHeader>

          <div className="flex-grow space-y-8 overflow-y-auto pb-24">
            <div className="space-y-3">
              <Label className="text-zinc-500 font-medium">Nome da rota (opcional)</Label>
              <Input 
                placeholder="segunda-feira" 
                className="h-14 rounded-xl bg-zinc-50 border-zinc-200 text-lg"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div className="space-y-4">
              <Label className="text-zinc-500 font-medium">Selecione a data</Label>
              <div className="space-y-3">
                <DateOption 
                  icon={<Calendar size={20} />}
                  label="Hoje"
                  sublabel="seg. 13 de abr."
                  selected={selectedDate === 'today'}
                  onClick={() => setSelectedDate('today')}
                />
                <DateOption 
                  icon={<Calendar size={20} />}
                  label="Amanhã"
                  sublabel="ter. 14 de abr."
                  selected={selectedDate === 'tomorrow'}
                  onClick={() => setSelectedDate('tomorrow')}
                />
                <DateOption 
                  icon={<Calendar size={20} />}
                  label="Escolher data"
                  onClick={() => {}}
                  hasArrow
                />
              </div>
            </div>

            <div className="space-y-4">
              <Label className="text-zinc-500 font-medium">Opções de início rápido</Label>
              <div className="flex items-center justify-between p-5 bg-zinc-50 rounded-2xl border border-zinc-100">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-zinc-600 shadow-sm">
                    <RotateCcw size={20} />
                  </div>
                  <span className="font-semibold text-lg">Reutilizar paradas anteriores</span>
                </div>
                <Checkbox 
                  checked={reuseStops} 
                  onCheckedChange={(checked) => setReuseStops(!!checked)}
                  className="w-6 h-6 rounded-md border-zinc-300 data-[state=checked]:bg-orange-600 data-[state=checked]:border-orange-600"
                />
              </div>
            </div>
          </div>

          <div className="absolute bottom-0 left-0 right-0 p-6 bg-white border-t border-zinc-100">
            <Button 
              className="w-full h-14 rounded-2xl bg-orange-600 hover:bg-orange-700 text-lg font-bold shadow-lg shadow-orange-100"
              onClick={handleSubmit}
            >
              Confirmar
            </Button>
          </div>
        </div>
      </SheetContent>
    </Sheet>
  );
}

function DateOption({ icon, label, sublabel, selected, onClick, hasArrow }: { icon: React.ReactNode, label: string, sublabel?: string, selected?: boolean, onClick: () => void, hasArrow?: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={`w-full flex items-center justify-between p-5 rounded-2xl border transition-all ${selected ? 'border-orange-600 bg-orange-50/30' : 'border-zinc-200 bg-white'}`}
    >
      <div className="flex items-center gap-4">
        <div className={`w-10 h-10 rounded-full flex items-center justify-center ${selected ? 'bg-orange-600 text-white' : 'bg-zinc-100 text-zinc-600'}`}>
          {icon}
        </div>
        <div className="flex items-center gap-2">
          <span className={`font-semibold text-lg ${selected ? 'text-orange-600' : 'text-zinc-900'}`}>{label}</span>
          {sublabel && <span className="text-zinc-400 font-medium">{sublabel}</span>}
        </div>
      </div>
      {hasArrow ? (
        <ChevronRight size={20} className="text-zinc-400" />
      ) : (
        <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${selected ? 'border-orange-600' : 'border-zinc-300'}`}>
          {selected && <div className="w-3 h-3 rounded-full bg-orange-600" />}
        </div>
      )}
    </button>
  );
}
