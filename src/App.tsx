import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Stop } from './types';
import { optimizeRoute } from './lib/route-optimizer';
import MapView from './components/MapView';
import AddStopDialog from './components/AddStopDialog';
import BottomDrawer from './components/BottomDrawer';
import ScanDialog from './components/ScanDialog';
import CreateRouteDialog from './components/CreateRouteDialog';
import { Toaster } from './components/ui/sonner';
import { toast } from 'sonner';
import { Navigation, Menu, Search, Mic, Camera, FileUp, Zap, Settings, User, MapPin } from 'lucide-react';
import { Button } from './components/ui/button';
import { startVoiceRecognition, geocodeAddress, reverseGeocode } from './services/smartServices';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';

export default function App() {
  const [stops, setStops] = useState<Stop[]>([]);
  const [activeStopId, setActiveStopId] = useState<string | undefined>();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isScanDialogOpen, setIsScanDialogOpen] = useState(false);
  const [isCreateRouteOpen, setIsCreateRouteOpen] = useState(false);
  const [isVoiceActive, setIsVoiceActive] = useState(false);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number; city?: string; state?: string } | null>(null);
  const [appState, setAppState] = useState<'setup' | 'importing' | 'confirming' | 'delivering'>('setup');
  const [routeSummary, setRouteSummary] = useState<{ distance: number; duration: number } | null>(null);
  const [importProgress, setImportProgress] = useState({ current: 0, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  const detectLocation = useCallback(() => {
    if ("geolocation" in navigator) {
      toast.info("Localizando sua posição...");
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const { latitude, longitude } = position.coords;
          try {
            const locationInfo = await reverseGeocode(latitude, longitude);
            setUserLocation({
              lat: latitude,
              lng: longitude,
              city: locationInfo?.city,
              state: locationInfo?.state
            });
            toast.success(`Localização detectada: ${locationInfo?.city || 'Sua área'}, ${locationInfo?.state || ''}`);
          } catch (e) {
            setUserLocation({ lat: latitude, lng: longitude });
            toast.success("Localização detectada.");
          }
        },
        (error) => {
          console.error("Error getting location", error);
          let msg = "Não foi possível obter sua localização.";
          if (error.code === 1) msg = "Permissão de localização negada. Ative nas configurações do navegador.";
          toast.error(msg);
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      toast.error("Seu navegador não suporta geolocalização.");
    }
  }, []);

  // Get user location on mount
  useEffect(() => {
    detectLocation();
  }, [detectLocation]);

  // Load from localStorage on mount
  useEffect(() => {
    const saved = localStorage.getItem('rota-na-mao-stops');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) {
          setStops(parsed);
          if (parsed.length > 0) setActiveStopId(parsed[0].id);
        }
      } catch (e) {
        console.error('Failed to parse saved stops', e);
      }
    }
  }, []);

  // Save to localStorage on change
  useEffect(() => {
    if (stops.length > 0) {
      localStorage.setItem('rota-na-mao-stops', JSON.stringify(stops));
    }
  }, [stops]);

  const handleStopClick = (stopId: string) => {
    setActiveStopId(stopId);
  };

  const handleStatusChange = (stopId: string, status: Stop['status']) => {
    setStops(prev => prev.map(s => s.id === stopId ? { ...s, status } : s));
    if (status === 'completed') {
      toast.success('Parada concluída!');
    }
  };

  const handleOptimize = () => {
    if (stops.length < 2) return;
    const optimized = optimizeRoute(stops);
    setStops(optimized);
    toast.info('Rota otimizada com sucesso!');
  };

  const addStopByAddress = async (address: string, contactName: string = '', phone: string = '', notes: string = '', cep: string = '') => {
    toast.info(`Localizando: ${address}...`);
    
    // Build a structured search string: Street, City, State
    let searchParts = [address];
    
    // Only append city/state if they aren't already in the address string
    const lowerAddress = address.toLowerCase();
    if (userLocation?.city && !lowerAddress.includes(userLocation.city.toLowerCase())) {
      searchParts.push(userLocation.city);
    }
    if (userLocation?.state && !lowerAddress.includes(userLocation.state.toLowerCase())) {
      searchParts.push(userLocation.state);
    }

    const searchAddress = searchParts.join(', ');
    const coords = await geocodeAddress(searchAddress, userLocation || undefined);
    
    const newStop: Stop = {
      id: Math.random().toString(36).substring(7),
      location: {
        lat: coords?.lat || (userLocation?.lat || -23.5505) + (Math.random() - 0.5) * 0.01,
        lng: coords?.lng || (userLocation?.lng || -46.6333) + (Math.random() - 0.5) * 0.01,
        address: address,
      },
      status: 'pending',
      order: stops.length,
      contactName,
      phone,
      notes,
      cep,
      originallyOrder: stops.length + 1
    };

    if (!coords) {
      toast.warning("Endereço não encontrado com precisão na sua cidade. Verifique no mapa.");
    }

    setStops(prev => [...prev, newStop]);
    setActiveStopId(newStop.id);
  };

  const handleVoiceInput = () => {
    setIsVoiceActive(true);
    toast.info("Ouvindo endereço...");
    
    startVoiceRecognition(
      async (text) => {
        setIsVoiceActive(false);
        await addStopByAddress(text);
        toast.success(`Endereço adicionado: ${text}`);
      },
      (err) => {
        setIsVoiceActive(false);
        toast.error(`Erro no reconhecimento: ${err}`);
      }
    );
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      const content = evt.target?.result;
      if (!content) return;

      const processData = async (data: any[]) => {
        if (!data || data.length === 0) {
          toast.error("A planilha parece estar vazia.");
          return;
        }

        setAppState('importing');
        setImportProgress({ current: 0, total: data.length });
        
        const newStops: Stop[] = [];
        
        for (let i = 0; i < data.length; i++) {
          const row = data[i];
          const rawAddress = row.Endereço || row.endereco || row.address || row.Endereço || row.Logradouro || row.Rua;
          if (!rawAddress) {
            setImportProgress(prev => ({ ...prev, current: i + 1 }));
            continue;
          }

          let fullAddress = [
            rawAddress,
            row.Número || row.numero || row.number || row.num,
            row.Bairro || row.bairro || row.neighborhood || row.Bairro,
            row.Cidade || row.cidade || row.city || row.Municipio,
            row.Estado || row.estado || row.state || row.UF,
            row.CEP || row.cep || row.zipcode || row.Cep
          ].filter(Boolean).join(', ');

          // If CEP is present, we should prioritize it in the string
          const rowCep = row.CEP || row.cep || row.zipcode || row.Cep;
          if (rowCep) {
            fullAddress = `${rawAddress}, ${row.Número || ''}, ${rowCep}, ${row.Cidade || userLocation?.city || ''}`;
          }

          setImportProgress({ current: i + 1, total: data.length });

          const coords = await geocodeAddress(fullAddress, userLocation || undefined);
          
          newStops.push({
            id: Math.random().toString(36).substring(7),
            location: {
              lat: coords?.lat || (userLocation?.lat || -23.5505) + (Math.random() - 0.5) * 0.01,
              lng: coords?.lng || (userLocation?.lng || -46.6333) + (Math.random() - 0.5) * 0.01,
              address: fullAddress,
            },
            status: 'pending' as const,
            order: i,
            contactName: row.Nome || row.nome || row.name || row.Cliente || row.Contato || row.contato || '',
            phone: row.Fone || row.fone || row.phone || row.telefone || row.Celular || row.Contato || row.contato || row.Contatos || row.contatos || '',
            cep: row.CEP || row.cep || '',
            originallyOrder: i + 1
          });
          
          // Nominatim usage policy: 1 request per second
          if (i < data.length - 1) await new Promise(r => setTimeout(r, 1000));
        }
        
        setStops(newStops);
        setAppState('setup'); // Go back to setup so user can see the list and optimize
        toast.success(`${newStops.length} paradas importadas com sucesso!`);
      };

      if (file.name.endsWith('.csv')) {
        Papa.parse(content as string, {
          header: true,
          skipEmptyLines: true,
          complete: (results) => processData(results.data)
        });
      } else {
        const dataArr = new Uint8Array(content as ArrayBuffer);
        const workbook = XLSX.read(dataArr, { type: 'array' });
        const sheetName = workbook.SheetNames[0];
        const data = XLSX.utils.sheet_to_json(workbook.Sheets[sheetName]);
        processData(data);
      }
    };
    
    if (file.name.endsWith('.csv')) {
      reader.readAsText(file);
    } else {
      reader.readAsArrayBuffer(file);
    }
  };

  const handleClearAll = () => {
    setStops([]);
    setActiveStopId(undefined);
    setAppState('setup');
    setRouteSummary(null);
    localStorage.removeItem('rota-na-mao-stops');
    toast.error('Rota limpa.');
  };

  const handleRouteUpdate = useCallback((summary: { distance: number; duration: number }) => {
    setRouteSummary(summary);
  }, []);

  return (
    <div className="flex h-screen w-full bg-zinc-100 overflow-hidden font-sans">
      <Toaster position="top-center" richColors />
      
      {appState === 'importing' && (
        <div className="fixed inset-0 z-[100] bg-white flex flex-col items-center justify-center p-8">
          <div className="w-24 h-24 bg-orange-100 rounded-full flex items-center justify-center mb-6 animate-pulse">
            <FileUp size={48} className="text-orange-600" />
          </div>
          <h2 className="text-2xl font-black text-zinc-900 mb-2">Importando Planilha</h2>
          <p className="text-zinc-500 font-bold mb-8 text-center max-w-xs">
            Geolocalizando endereços... Isso pode levar alguns minutos devido aos limites de precisão.
          </p>
          <div className="w-full max-w-xs h-3 bg-zinc-100 rounded-full overflow-hidden mb-4">
            <div 
              className="h-full bg-orange-600 transition-all duration-500" 
              style={{ width: `${(importProgress.current / importProgress.total) * 100}%` }}
            />
          </div>
          <p className="text-orange-600 font-black text-lg">
            {importProgress.current} / {importProgress.total}
          </p>
        </div>
      )}

      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        accept=".csv,.xlsx,.xls" 
        onChange={handleFileUpload}
      />

      {/* Floating Map UI */}
      <main className="relative w-full h-full flex flex-col">
        {/* Top Floating Bar */}
        <div className="absolute top-6 left-4 right-4 z-30 flex items-center gap-3">
          <Button 
            variant="secondary" 
            size="icon" 
            className="w-12 h-12 rounded-full bg-white shadow-xl border-none hover:bg-zinc-50 active:scale-95 transition-all"
            onClick={detectLocation}
            title="Detectar minha localização"
          >
            <MapPin size={24} className={userLocation ? "text-orange-600" : "text-zinc-400"} />
          </Button>
          
          <div className="flex-grow h-12 bg-white rounded-2xl shadow-xl flex items-center px-4 gap-3 border border-zinc-100">
            <Search size={20} className="text-zinc-400" />
            <input 
              type="text" 
              placeholder="Para onde vamos?" 
              className="bg-transparent border-none outline-none w-full text-zinc-900 placeholder:text-zinc-400 font-medium"
              onFocus={() => setIsAddDialogOpen(true)}
              readOnly
            />
            <div className="flex items-center gap-2">
              <button onClick={handleVoiceInput} className={`p-2 rounded-lg transition-colors ${isVoiceActive ? 'bg-red-50 text-red-600' : 'hover:bg-zinc-50 text-zinc-400'}`}>
                <Mic size={20} />
              </button>
              <div className="w-px h-6 bg-zinc-100" />
              <button onClick={() => setIsScanDialogOpen(true)} className="p-2 rounded-lg hover:bg-zinc-50 text-zinc-400">
                <Camera size={20} />
              </button>
            </div>
          </div>

          <Button variant="secondary" size="icon" className="w-12 h-12 rounded-full bg-white shadow-xl border-none hover:bg-zinc-50 active:scale-95 transition-all">
            <User size={24} />
          </Button>
        </div>

        {/* Map View */}
        <div className="absolute inset-0 z-10">
          <MapView 
            stops={stops} 
            activeStopId={activeStopId}
            userLocation={userLocation}
            onStopClick={handleStopClick}
            onLocate={detectLocation}
            onRouteUpdate={handleRouteUpdate}
          />
        </div>

        {/* Bottom Drawer */}
        <BottomDrawer 
          stops={stops}
          activeStopId={activeStopId}
          appState={appState}
          routeSummary={routeSummary}
          onStopClick={handleStopClick}
          onStatusChange={handleStatusChange}
          onOptimize={handleOptimize}
          onAddStop={() => setIsAddDialogOpen(true)}
          onClearAll={handleClearAll}
          onImport={() => fileInputRef.current?.click()}
          onVoice={handleVoiceInput}
          onScan={() => setIsScanDialogOpen(true)}
          onStartRoute={() => setAppState('delivering')}
          onConfirmRoute={() => setAppState(prev => prev === 'confirming' ? 'setup' : 'confirming')}
        />
      </main>

      <AddStopDialog 
        isOpen={isAddDialogOpen}
        onClose={() => setIsAddDialogOpen(false)}
        onAdd={(data) => {
          addStopByAddress(data.address, data.contactName, data.phone, data.notes);
          toast.success("Parada adicionada!");
        }}
      />

      <ScanDialog 
        isOpen={isScanDialogOpen}
        onClose={() => setIsScanDialogOpen(false)}
        onAddressFound={(address) => {
          addStopByAddress(address);
          toast.success("Endereço extraído com sucesso!");
        }}
      />

      <CreateRouteDialog 
        isOpen={isCreateRouteOpen}
        onClose={() => setIsCreateRouteOpen(false)}
        onConfirm={(data) => {
          if (!data.reuseStops) setStops([]);
          toast.success(`Rota "${data.name || 'Nova Rota'}" criada!`);
        }}
      />
    </div>
  );
}
