import React, { useState, useRef } from 'react';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription, SheetFooter } from './ui/sheet';
import { Button } from './ui/button';
import { Camera, RefreshCw, Check, X } from 'lucide-react';
import { extractAddressFromImage } from '../services/smartServices';
import { toast } from 'sonner';

interface ScanDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onAddressFound: (address: string) => void;
}

export default function ScanDialog({ isOpen, onClose, onAddressFound }: ScanDialogProps) {
  const [isScanning, setIsScanning] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      toast.error("Não foi possível acessar a câmera.");
      console.error(err);
    }
  };

  const captureImage = () => {
    if (videoRef.current && canvasRef.current) {
      const context = canvasRef.current.getContext('2d');
      if (context) {
        canvasRef.current.width = videoRef.current.videoWidth;
        canvasRef.current.height = videoRef.current.videoHeight;
        context.drawImage(videoRef.current, 0, 0);
        const dataUrl = canvasRef.current.toDataURL('image/jpeg');
        setPreviewUrl(dataUrl);
        
        // Stop camera stream
        const stream = videoRef.current.srcObject as MediaStream;
        stream?.getTracks().forEach(track => track.stop());
      }
    }
  };

  const processImage = async () => {
    if (!previewUrl) return;
    
    setIsScanning(true);
    toast.info("Processando etiqueta...");
    
    const address = await extractAddressFromImage(previewUrl);
    
    setIsScanning(false);
    if (address) {
      onAddressFound(address);
      onClose();
      setPreviewUrl(null);
    } else {
      toast.error("Não foi possível encontrar um endereço. Tente novamente.");
      setPreviewUrl(null);
      startCamera();
    }
  };

  React.useEffect(() => {
    if (isOpen) {
      startCamera();
    } else {
      // Cleanup
      if (videoRef.current?.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
      setPreviewUrl(null);
    }
  }, [isOpen]);

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent side="bottom" className="h-[80%] rounded-t-[32px]">
        <SheetHeader>
          <SheetTitle>Escanear Pacote</SheetTitle>
          <SheetDescription>
            Aponte a câmera para a etiqueta de endereço do pacote.
          </SheetDescription>
        </SheetHeader>

        <div className="flex-grow relative mt-4 bg-black rounded-2xl overflow-hidden aspect-[3/4]">
          {!previewUrl ? (
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              className="w-full h-full object-cover"
            />
          ) : (
            <img src={previewUrl} className="w-full h-full object-cover" />
          )}
          
          <canvas ref={canvasRef} className="hidden" />
          
          {isScanning && (
            <div className="absolute inset-0 bg-black/50 flex flex-col items-center justify-center text-white">
              <RefreshCw className="animate-spin mb-2" size={32} />
              <span>Analisando...</span>
            </div>
          )}
        </div>

        <div className="flex gap-4 mt-6">
          {!previewUrl ? (
            <Button className="w-full h-14 rounded-2xl text-lg" onClick={captureImage}>
              <Camera className="mr-2" /> Capturar
            </Button>
          ) : (
            <>
              <Button variant="outline" className="flex-grow h-14 rounded-2xl" onClick={() => { setPreviewUrl(null); startCamera(); }}>
                <RefreshCw className="mr-2" /> Repetir
              </Button>
              <Button className="flex-grow h-14 rounded-2xl bg-green-600 hover:bg-green-700" onClick={processImage} disabled={isScanning}>
                <Check className="mr-2" /> Usar Endereço
              </Button>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
