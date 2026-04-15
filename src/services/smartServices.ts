import { GoogleGenerativeAI } from "@google/generative-ai";

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || "");

/**
 * Converte um endereço em coordenadas (Lat/Lon)
 * Otimizado para precisão brasileira (CEP + Logradouro)
 */
export async function geocodeAddress(address: string, bias?: { lat: number; lng: number }): Promise<{ lat: number; lng: number } | null> {
  try {
    const cleanAddress = address.trim();
    if (!cleanAddress) return null;

    // Extrai o CEP para busca prioritária
    const cepMatch = cleanAddress.match(/\d{5}-?\d{3}/);
    const cep = cepMatch ? cepMatch[0].replace('-', '') : null;

    const trySearch = async (params: string) => {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&addressdetails=1&countrycodes=br${params}`;
      const response = await fetch(url, {
        headers: {
          'Accept-Language': 'pt-BR',
          'User-Agent': 'EntregasFlashApp/1.0'
        }
      });
      if (!response.ok) return null;
      const data = await response.json();
      return data && data.length > 0 ? { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) } : null;
    };

    // Estratégia 1: Busca estruturada por CEP
    if (cep) {
      const streetPart = cleanAddress.split(',')[0].replace(cepMatch![0], '').trim();
      const result = await trySearch(`&postalcode=${cep}${streetPart ? `&street=${encodeURIComponent(streetPart)}` : ''}`);
      if (result) return result;
    }

    // Estratégia 2: Busca por query completa com viés de localização
    let biasParams = '';
    if (bias) {
      const viewbox = `${bias.lng - 0.5},${bias.lat + 0.5},${bias.lng + 0.5},${bias.lat - 0.5}`;
      biasParams = `&viewbox=${viewbox}&bounded=0`;
    }
    const result2 = await trySearch(`&q=${encodeURIComponent(cleanAddress)}${biasParams}`);
    if (result2) return result2;

    // Estratégia 3: Usar Gemini para "limpar" o endereço e tentar novamente
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Standardize this Brazilian address for a GPS search. Return ONLY the standardized string in the format "Street Name, Number, Neighborhood, City, State, CEP". If you can't identify it, return "ERROR". Address: ${cleanAddress}`;
      const aiResult = await model.generateContent(prompt);
      const standardized = aiResult.response.text().trim();
      
      if (standardized !== "ERROR") {
        const resultAI = await trySearch(`&q=${encodeURIComponent(standardized)}${biasParams}`);
        if (resultAI) return resultAI;
      }
    } catch (e) {
      console.error("Gemini standardization failed", e);
    }

    return null;
  } catch (error) {
    console.error("Geocoding error:", error);
    return null;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<{ city?: string; state?: string } | null> {
  try {
    const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`, {
      headers: {
        'Accept-Language': 'pt-BR'
      }
    });
    const data = await response.json();
    if (data && data.address) {
      return {
        city: data.address.city || data.address.town || data.address.village,
        state: data.address.state
      };
    }
    return null;
  } catch (error) {
    console.error("Reverse geocoding error:", error);
    return null;
  }
}

export async function extractAddressFromImage(base64Image: string): Promise<string | null> {
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
    const imageData = base64Image.split(',')[1] || base64Image;
    const prompt = "Extract only the delivery address from this package label. Return only the address string, nothing else. If no address is found, return 'NOT_FOUND'.";
    
    const result = await model.generateContent([
      prompt,
      {
        inlineData: {
          data: imageData,
          mimeType: "image/jpeg"
        }
      }
    ]);

    const text = result.response.text().trim();
    return text === "NOT_FOUND" ? null : text;
  } catch (error) {
    console.error("Error extracting address:", error);
    return null;
  }
}

export function startVoiceRecognition(onResult: (text: string) => void, onError: (err: string) => void) {
  const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
  
  if (!SpeechRecognition) {
    onError("Reconhecimento de voz não suportado.");
    return null;
  }

  const recognition = new SpeechRecognition();
  recognition.lang = 'pt-BR';
  recognition.interimResults = false;
  recognition.maxAlternatives = 1;

  recognition.onresult = (event: any) => {
    const text = event.results[0][0].transcript;
    onResult(text);
  };

  recognition.onerror = (event: any) => {
    onError(event.error);
  };

  recognition.start();
  return recognition;
}
