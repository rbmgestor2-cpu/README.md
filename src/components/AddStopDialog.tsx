import React, { useState } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from './ui/sheet';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { MapPin, User, Phone, FileText } from 'lucide-react';

interface AddStopDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAdd: (stopData: { address: string; contactName: string; phone: string; notes: string }) => void;
}

export default function AddStopDialog({ isOpen, onClose, onAdd }: AddStopDialogProps) {
  const [address, setAddress] = useState('');
  const [contactName, setContactName] = useState('');
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!address) return;
    
    onAdd({ address, contactName, phone, notes });
    setAddress('');
    setContactName('');
    setPhone('');
    setNotes('');
    onClose();
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[80%] rounded-t-[32px]">
        <SheetHeader>
          <SheetTitle>Adicionar Parada</SheetTitle>
          <SheetDescription>
            Insira os detalhes da entrega ou visita abaixo.
          </SheetDescription>
        </SheetHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-6">
          <div className="space-y-2">
            <Label htmlFor="address" className="flex items-center gap-2">
              <MapPin size={14} /> Endereço
            </Label>
            <Input 
              id="address" 
              placeholder="Rua, Número, Bairro, Cidade" 
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="contact" className="flex items-center gap-2">
              <User size={14} /> Nome do Contato
            </Label>
            <Input 
              id="contact" 
              placeholder="Ex: João Silva" 
              value={contactName}
              onChange={(e) => setContactName(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="phone" className="flex items-center gap-2">
              <Phone size={14} /> Telefone
            </Label>
            <Input 
              id="phone" 
              placeholder="(11) 99999-9999" 
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes" className="flex items-center gap-2">
              <FileText size={14} /> Observações
            </Label>
            <Input 
              id="notes" 
              placeholder="Ex: Deixar na portaria" 
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <SheetFooter className="pt-4">
            <Button type="button" variant="outline" onClick={onClose} className="flex-grow">
              Cancelar
            </Button>
            <Button type="submit" className="flex-grow">
              Adicionar
            </Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>
  );
}
