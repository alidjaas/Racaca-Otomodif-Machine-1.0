
import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Tab, GeneratedImage, ModificationType } from './types';
import { generateRepaintVisualizations, generatePrintablePattern, generatePartModificationImages } from './services/geminiService';
import { fileToBase64 } from './utils/fileUtils';
import { CheckIcon, ChevronDownIcon, HeartIcon, UploadIcon, WarningIcon, XIcon, DownloadIcon, TrashIcon, GalleryIcon, SpinnerIcon, StarIcon, MagnifyingGlassPlusIcon } from './components/icons';
import { ImageUploader } from './components/ImageUploader';
import { Modal } from './components/Modal';
import { Gallery } from './components/Gallery';
import { TechGridPattern, EngineBlueprint } from './components/AutomotiveDecorations';
import { Card } from './components/Card';
import { Dropdown } from './components/Dropdown';

const PAINT_TYPES = ['Solid', 'Metallic', 'Matte', 'Candy', 'Chrome', 'Color Shift / Chameleon', 'Glossy', 'Satin', 'Pearl'];
const PAINT_STYLES = ['Simple', 'Minimalis', 'Full Print', 'Sporty', 'Racing', 'Elegan', 'Abstrak', 'Tribal'];

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<Tab>(Tab.Home);
  
  // Home Tab State
  const [termsVisible, setTermsVisible] = useState(false);
  const [howToVisible, setHowToVisible] = useState(false);
  const [termsScrolled, setTermsScrolled] = useState(false);
  const [howToScrolled, setHowToScrolled] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);

  // Main Menu State
  const [modificationType, setModificationType] = useState<ModificationType>(ModificationType.ReplacePart);
  const [styleImage, setStyleImage] = useState<File | null>(null);
  const [vehicleImage, setVehicleImage] = useState<File | null>(null);
  const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [styleImagePreview, setStyleImagePreview] = useState<string | null>(null);
  
  // Part Flow State
  const [partSource, setPartSource] = useState<'image' | 'link'>('image');
  const [partLink, setPartLink] = useState('');
  const [partToRemoveDescription, setPartToRemoveDescription] = useState('');

  // Repaint Flow State
  const [paintType, setPaintType] = useState<string>('');
  const [paintStyle, setPaintStyle] = useState<string>('');
  const [designSource, setDesignSource] = useState<'image' | 'text'>('image');
  const [designDescription, setDesignDescription] = useState('');
  const [generatedVisuals, setGeneratedVisuals] = useState<GeneratedImage[]>([]);
  const [selectedVisual, setSelectedVisual] = useState<GeneratedImage | null>(null);
  const [isGeneratingVisuals, setIsGeneratingVisuals] = useState(false);
  const [finalDesignPattern, setFinalDesignPattern] = useState<GeneratedImage | null>(null);
  const [isGeneratingPattern, setIsGeneratingPattern] = useState(false);


  // Gallery State
  const [savedImages, setSavedImages] = useState<GeneratedImage[]>([]);
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  
  // Modal State
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);
  const [fullscreenImageSrc, setFullscreenImageSrc] = useState<string | null>(null);

  useEffect(() => {
    if (!styleImage) {
      setStyleImagePreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(styleImage);
    setStyleImagePreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [styleImage]);

  const handleScroll = (e: React.UIEvent<HTMLDivElement>, type: 'terms' | 'howTo') => {
    const { scrollTop, scrollHeight, clientHeight } = e.currentTarget;
    if (scrollHeight - scrollTop <= clientHeight + 1) {
      if (type === 'terms') setTermsScrolled(true);
      if (type === 'howTo') setHowToScrolled(true);
    }
  };

  const handleAcceptTerms = () => {
    if (!termsAccepted) {
      setTermsAccepted(true);
      setTimeout(() => {
        setActiveTab(Tab.Main);
      }, 250);
    }
  };

  const handleGenerateVisuals = async () => {
    if (!paintType || !paintStyle || !vehicleImage || (designSource === 'image' && !styleImage) || (designSource === 'text' && !designDescription)) {
      setError("Silakan lengkapi semua opsi dan unggah gambar kendaraan.");
      return;
    }
    setIsGeneratingVisuals(true);
    setError(null);
    setGeneratedVisuals([]);
    setSelectedVisual(null);
    setFinalDesignPattern(null);

    try {
      const styleBase64 = styleImage && designSource === 'image' ? await fileToBase64(styleImage) : null;
      const vehicleBase64 = await fileToBase64(vehicleImage);
      const designs = await generateRepaintVisualizations(paintType, paintStyle, styleBase64, designDescription, vehicleBase64);
      setGeneratedVisuals(designs);
    } catch (err) {
      console.error(err);
      const errorMessage = (err as Error).message || 'Gagal menghasilkan visualisasi. Silakan coba lagi.';
      if (errorMessage.includes('RESOURCE_EXHAUSTED')) {
         setError("Anda telah melebihi kuota saat ini. Silakan periksa paket dan detail penagihan Anda.");
      } else {
         setError(errorMessage);
      }
    } finally {
      setIsGeneratingVisuals(false);
    }
  };
  
  const handleGeneratePattern = async () => {
    if (!selectedVisual) {
        setError("Silakan pilih salah satu visualisasi favorit Anda terlebih dahulu.");
        return;
    }
    if (!vehicleImage) {
        setError("Gambar kendaraan asli tidak ditemukan. Silakan unggah kembali di langkah 3.");
        return;
    }

    setIsGeneratingPattern(true);
    setError(null);
    setFinalDesignPattern(null);

    try {
        const vehicleBase64 = await fileToBase64(vehicleImage);
        const patternImage = await generatePrintablePattern(selectedVisual.src, vehicleBase64);
        setFinalDesignPattern(patternImage);
    } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'Gagal membuat pola desain. Silakan coba lagi.');
    } finally {
        setIsGeneratingPattern(false);
    }
  };

  const handleGeneratePartModification = async () => {
    if (!isPartFlowReady()) {
        setError("Silakan lengkapi semua gambar dan input yang diperlukan.");
        return;
    }
    setIsLoading(true);
    setError(null);
    setGeneratedImages([]);

    try {
        const vehicleBase64 = await fileToBase64(vehicleImage!);
        let styleBase64: string | null = null;
        let description: string | undefined = undefined;

        if (modificationType === ModificationType.RemovePart) {
            description = partToRemoveDescription;
        } else { // ReplacePart or AddAccessory
            if (partSource === 'image' && styleImage) {
                styleBase64 = await fileToBase64(styleImage);
            } else if (partSource === 'link') {
                description = partLink;
            }
        }
        
        const images = await generatePartModificationImages(modificationType, vehicleBase64, styleBase64, description);
        setGeneratedImages(images);
    } catch (err) {
        console.error(err);
        setError(err instanceof Error ? err.message : 'Gagal menghasilkan gambar. Silakan coba lagi.');
    } finally {
        setIsLoading(false);
    }
  };
  
  const isPartFlowReady = () => {
    if (!vehicleImage) return false;
    if (modificationType === ModificationType.RemovePart) {
        return !!partToRemoveDescription.trim();
    }
    if ([ModificationType.ReplacePart, ModificationType.AddAccessory].includes(modificationType)) {
        return (partSource === 'image' && !!styleImage) || (partSource === 'link' && !!partLink.trim());
    }
    return false;
  };

  const resetPartFlow = () => {
    setStyleImage(null);
    setVehicleImage(null);
    setGeneratedImages([]);
    setError(null);
    setPartSource('image');
    setPartLink('');
    setPartToRemoveDescription('');
  };
  
  const resetRepaintFlow = () => {
    setPaintType('');
    setPaintStyle('');
    setDesignSource('image');
    setDesignDescription('');
    setStyleImage(null);
    setGeneratedVisuals([]);
    setSelectedVisual(null);
    setVehicleImage(null);
    setGeneratedImages([]);
    setError(null);
    setFinalDesignPattern(null);
    setIsGeneratingPattern(false);
  }

  const resetAllFlowStates = () => {
    resetPartFlow();
    resetRepaintFlow();
  };

  const handleReset = () => {
    resetAllFlowStates();
    setIsResetModalOpen(false);
  };
  
  const toggleSaveImage = (image: GeneratedImage) => {
    if (savedImages.find(img => img.id === image.id)) {
      setSavedImages(savedImages.filter(img => img.id !== image.id));
    } else {
      setSavedImages([...savedImages, image]);
    }
  };

  const isImageSaved = (image: GeneratedImage) => savedImages.some(img => img.id === image.id);

  const downloadImage = (src: string, id: string) => {
    const link = document.createElement('a');
    link.href = src;
    link.download = `racaca-otomodif-${id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const MemoizedGallery = React.memo(Gallery);
  const availableTabs = termsAccepted ? Object.values(Tab) : [Tab.Home];

  const renderMainMenu = () => {
    const showPartModificationFlow = [ModificationType.ReplacePart, ModificationType.AddAccessory, ModificationType.RemovePart].includes(modificationType);

    return (
      <>
        <Card className="mb-8">
            <Dropdown
                label="Elemen Modifikasi"
                selectedValue={modificationType}
                options={Object.values(ModificationType).filter(t => t !== ModificationType.None)}
                onSelect={(val) => {
                    resetAllFlowStates();
                    setModificationType(val as ModificationType);
                }}
                placeholder="-- Pilih Jenis Modifikasi --"
            />
        </Card>

        {modificationType === ModificationType.Repaint && (
          <div className="space-y-8 animate-fade-in">
            <Card>
              <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-4">1. Tentukan Konsep Cat</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Dropdown label="Jenis Cat" selectedValue={paintType} options={PAINT_TYPES} onSelect={setPaintType} placeholder="Pilih jenis cat" />
                <Dropdown label="Gaya Gambar" selectedValue={paintStyle} options={PAINT_STYLES} onSelect={setPaintStyle} placeholder="Pilih gaya" />
              </div>
            </Card>

            <Card>
              <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-4">2. Referensi Desain</h3>
              <div className="flex space-x-4 mb-4 border border-slate-700 rounded-lg p-1 bg-slate-900 self-start">
                <button onClick={() => setDesignSource('image')} className={`px-4 py-2 rounded-md transition ${designSource === 'image' ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}>Gambar</button>
                <button onClick={() => setDesignSource('text')} className={`px-4 py-2 rounded-md transition ${designSource === 'text' ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}>Deskripsi</button>
              </div>
              
              {designSource === 'image' ? (
                 <div className="relative flex-grow flex items-center justify-center border-2 border-dashed border-slate-600 rounded-lg p-4 transition-colors hover:border-blue-500 min-h-[150px] w-full">
                    {!styleImagePreview ? (
                      <label htmlFor="style-uploader-custom" className="cursor-pointer text-center">
                        <UploadIcon className="w-10 h-10 mx-auto text-slate-500 mb-2" />
                        <span className="text-blue-400 font-semibold">Pilih gambar referensi</span>
                        <input id="style-uploader-custom" type="file" accept="image/*" className="hidden" onChange={(e) => setStyleImage(e.target.files?.[0] ?? null)} />
                      </label>
                    ) : (
                      <div className="relative w-full h-full">
                        <img src={styleImagePreview} alt="Preview Gaya" className="w-full h-full object-contain max-h-48" />
                        <button onClick={() => setStyleImage(null)} className="absolute top-2 right-2 p-1 bg-slate-900/70 text-white rounded-full hover:bg-red-500 transition"><XIcon className="w-5 h-5" /></button>
                      </div>
                    )}
                </div>
              ) : (
                <textarea 
                    value={designDescription}
                    onChange={(e) => setDesignDescription(e.target.value)}
                    placeholder="Contoh: Desain ombak ala Jepang dengan warna biru dan putih, dengan aksen bunga sakura..."
                    className="w-full bg-slate-700 border border-slate-600 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-blue-500 h-28 resize-none"
                />
              )}
            </Card>

            <Card>
                <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-4">3. Unggah Kendaraan Anda</h3>
                <ImageUploader id="vehicle-uploader-repaint" imageFile={vehicleImage} onImageChange={setVehicleImage} />
            </Card>

            <div className="text-center">
                <button onClick={handleGenerateVisuals} disabled={isGeneratingVisuals || !vehicleImage} className="w-full md:w-auto px-12 py-4 bg-yellow-400 text-slate-900 font-bold text-lg rounded-lg shadow-lg hover:bg-yellow-300 transition-all transform hover:scale-105 disabled:bg-slate-600 disabled:cursor-not-allowed">
                    {isGeneratingVisuals ? <><SpinnerIcon className="w-6 h-6 mr-3" /> Menciptakan Visual...</> : 'Generate Visualisasi'}
                </button>
            </div>

            {isGeneratingVisuals && <div className="text-center text-blue-400">AI sedang memodifikasi kendaraan Anda...</div>}
            
            {generatedVisuals.length > 0 && (
              <Card className="animate-fade-in">
                  <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-4 text-center">4. Pilih Visualisasi Favorit Anda</h3>
                  <p className="text-center text-sm text-slate-400 mb-6">Arahkan kursor ke gambar untuk melihat opsi Unduh, Preview, dan Pilih Desain Favorit.</p>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {generatedVisuals.map(design => (
                        <div key={design.id} className={`relative group rounded-lg overflow-hidden border-4 transition-all ${selectedVisual?.id === design.id ? 'border-yellow-400' : 'border-transparent'}`}>
                          <img src={design.src} alt="Konsep Desain" className="w-full h-auto object-cover aspect-square" />
                          <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                            <button onClick={() => downloadImage(design.src, design.id)} className="p-3 rounded-full bg-slate-900/50 hover:bg-green-500 transition-colors" title="Unduh Gambar">
                                <DownloadIcon className="w-6 h-6 text-white" />
                            </button>
                            <button onClick={() => setFullscreenImageSrc(design.src)} className="p-3 rounded-full bg-slate-900/50 hover:bg-blue-500 transition-colors" title="Lihat Penuh">
                                <MagnifyingGlassPlusIcon className="w-6 h-6 text-white" />
                            </button>
                            <button onClick={() => setSelectedVisual(design)} className="p-3 rounded-full bg-slate-900/50 hover:bg-yellow-500 transition-colors" title="Pilih Desain Ini">
                                <StarIcon className={`w-6 h-6 transition-colors ${selectedVisual?.id === design.id ? 'text-yellow-400' : 'text-white'}`} />
                            </button>
                          </div>
                        </div>
                      ))}
                  </div>
              </Card>
            )}

            {selectedVisual && (
              <div className="space-y-8 animate-fade-in">
                <Card>
                    <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-4 text-center">5. Buat Pola Desain (Untuk Dicetak)</h3>
                    <p className="text-center text-sm text-slate-400 mb-6">Sekarang, kami akan mengekstrak desain dari modifikasi pilihan Anda menjadi pola datar yang bisa Anda unduh dan berikan ke bengkel modifikasi.</p>
                    <div className="text-center">
                        <button onClick={handleGeneratePattern} disabled={isGeneratingPattern} className="w-full md:w-auto px-12 py-4 bg-blue-600 text-white font-bold text-lg rounded-lg shadow-lg hover:bg-blue-500 transition-all transform hover:scale-105 disabled:bg-slate-600">
                        {isGeneratingPattern ? <><SpinnerIcon className="w-6 h-6 mr-3" /> Mengekstrak Pola...</> : 'Buat Pola Desain'}
                        </button>
                    </div>
                </Card>
              </div>
            )}
            
            {isGeneratingPattern && <div className="text-center text-blue-400">AI sedang menggambar pola cetak...</div>}

            {finalDesignPattern && (
                <Card className="animate-fade-in">
                    <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-4 text-center">Pola Desain Anda Siap!</h3>
                    <p className="text-center text-sm text-slate-400 mb-4">Gunakan gambar ini sebagai referensi untuk dicetak.</p>
                    <div className="relative group max-w-md mx-auto">
                        <img src={finalDesignPattern.src} alt="Pola Desain Final" className="w-full h-auto rounded-lg border-2 border-blue-500" />
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                            <button onClick={() => downloadImage(finalDesignPattern.src, finalDesignPattern.id)} className="p-4 rounded-full bg-slate-900/70 text-white hover:bg-blue-500 transition-colors flex items-center gap-2">
                                <DownloadIcon className="w-8 h-8" /> <span className="font-bold">Unduh Pola</span>
                            </button>
                        </div>
                    </div>
                </Card>
            )}
            
            { (generatedVisuals.length > 0 || finalDesignPattern) && <div className="flex justify-center mt-8">
                <button onClick={() => setIsResetModalOpen(true)} className="px-8 py-3 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 transition-colors">
                    Atur Ulang
                </button>
            </div>}
          </div>
        )}
        
        {showPartModificationFlow && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8 animate-fade-in">
              <Card>
                {modificationType === ModificationType.RemovePart ? (
                  <>
                    <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-2">1. Deskripsikan Part</h3>
                    <p className="text-sm text-slate-400 mb-4">Jelaskan bagian mana yang ingin Anda hilangkan dari kendaraan.</p>
                    <textarea
                      value={partToRemoveDescription}
                      onChange={(e) => setPartToRemoveDescription(e.target.value)}
                      placeholder="Contoh: hilangkan batok stang dan spion"
                      className="w-full bg-slate-700 border border-slate-600 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-blue-500 h-28 resize-none"
                    />
                  </>
                ) : ( // ReplacePart or AddAccessory
                  <>
                    <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-2">1. Referensi Part</h3>
                    <div className="flex space-x-2 mb-4 border border-slate-700 rounded-lg p-1 bg-slate-900 self-start">
                      <button onClick={() => setPartSource('image')} className={`px-4 py-2 rounded-md transition ${partSource === 'image' ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}>Gambar</button>
                      <button onClick={() => setPartSource('link')} className={`px-4 py-2 rounded-md transition ${partSource === 'link' ? 'bg-blue-600 text-white' : 'hover:bg-slate-700'}`}>Tautan Produk</button>
                    </div>
                    {partSource === 'image' ? (
                      <ImageUploader id="style-uploader-part" description="Unggah gambar part yang ingin Anda gunakan." imageFile={styleImage} onImageChange={setStyleImage} />
                    ) : (
                      <div className="flex flex-col h-full">
                        <p className="text-sm text-slate-400 mb-4">Masukkan tautan menuju halaman produk part.</p>
                        <input
                          type="url"
                          value={partLink}
                          onChange={(e) => setPartLink(e.target.value)}
                          placeholder="https://example.com/product-page"
                          className="w-full bg-slate-700 border border-slate-600 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    )}
                  </>
                )}
              </Card>
              <Card>
                <ImageUploader id="vehicle-uploader-part" title="2. Unggah Kendaraan Anda" description="Unggah foto motor atau mobil." imageFile={vehicleImage} onImageChange={setVehicleImage} />
              </Card>
            </div>
             <div className="text-center mb-8">
                <button onClick={handleGeneratePartModification} disabled={!isPartFlowReady() || isLoading} className="w-full md:w-auto px-12 py-4 bg-yellow-400 text-slate-900 font-bold text-lg md:text-xl rounded-lg shadow-lg hover:bg-yellow-300 transition-all duration-300 transform hover:scale-105 disabled:bg-slate-600 disabled:cursor-not-allowed disabled:scale-100 flex items-center justify-center mx-auto">
                    {isLoading ? <><SpinnerIcon className="w-6 h-6 mr-3" /> Processing...</> : 'Cek Visual'}
                </button>
            </div>

            {error && <p className="text-center text-red-500 mb-4">{error}</p>}
            {isLoading && (
              <div className="text-center my-8 p-8 bg-slate-800/50 rounded-lg border border-blue-500/50 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-yellow-400 animate-scan"></div>
                <SpinnerIcon className="w-10 h-10 mx-auto mb-4 text-yellow-400" />
                <p className="text-xl font-orbitron text-blue-400">AI SEDANG BERKREASI</p>
                <p className="text-slate-400">Mohon tunggu sejenak, visualisasi sedang diproses...</p>
              </div>
            )}

            {generatedImages.length > 0 && (
                <div className="animate-fade-in">
                    <h3 className="text-2xl font-bold font-orbitron mb-6 text-center text-blue-500">Hasil Visualisasi</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                        {generatedImages.map((image) => (
                            <div key={image.id} className="group relative bg-slate-800 rounded-lg overflow-hidden border-2 border-transparent hover:border-blue-500 transition-all duration-300 shadow-lg">
                                <img src={image.src} alt={`Generated style ${image.promptStyle}`} className="w-full h-auto object-cover aspect-square" />
                                <div className="absolute bottom-0 left-0 w-full bg-gradient-to-t from-black/80 to-transparent p-4">
                                  <p className="text-xs text-slate-400">©{new Date().getFullYear()} Racaca Otomodif Machine 1.0. All Rights Reserved.</p>
                                </div>
                                <div className="absolute top-2 right-2 flex flex-col space-y-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                    <button onClick={() => toggleSaveImage(image)} className={`p-2.5 rounded-full transition-colors ${isImageSaved(image) ? 'bg-red-500 text-white' : 'bg-slate-900/50 text-white hover:bg-red-500'}`}>
                                        <HeartIcon className="w-6 h-6" />
                                    </button>
                                    <button onClick={() => downloadImage(image.src, image.id)} className="p-2.5 rounded-full bg-slate-900/50 text-white hover:bg-blue-500 transition-colors">
                                        <DownloadIcon className="w-6 h-6" />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                    <div className="flex flex-col sm:flex-row justify-center mt-8 gap-4">
                      <button onClick={handleGeneratePartModification} disabled={isLoading} className="w-full sm:w-auto px-8 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-500 transition-colors disabled:bg-slate-600">
                          {isLoading ? <><SpinnerIcon className="w-5 h-5 mr-2" /> Generating...</> : 'Coba Gaya Lain'}
                      </button>
                      <button onClick={() => setIsResetModalOpen(true)} className="w-full sm:w-auto px-8 py-3 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 transition-colors">
                          Atur Ulang
                      </button>
                    </div>
                </div>
            )}
            
            {generatedImages.length > 0 && <div className="flex justify-center mt-8">
                <button onClick={() => setIsResetModalOpen(true)} className="px-8 py-3 bg-slate-700 text-white font-semibold rounded-lg hover:bg-slate-600 transition-colors">
                    Atur Ulang
                </button>
            </div>}
          </>
        )}
      </>
    );
  };
  
  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 relative">
      <TechGridPattern />
      <header className="sticky top-0 z-30 bg-slate-900/80 backdrop-blur-sm shadow-lg shadow-slate-950/50">
        <div className="container mx-auto px-4">
          <div className="flex justify-between items-center py-4 border-b-2 border-yellow-400">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold font-orbitron text-yellow-400">
              RACACA<span className="text-blue-500">OTOMODIF</span>
            </h1>
            <nav className="hidden md:flex space-x-6">
              {availableTabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-4 py-2 font-semibold transition-colors duration-300 rounded-md ${
                    activeTab === tab ? 'bg-yellow-400 text-slate-900' : 'text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </nav>
            <div className="md:hidden">
              <select 
                value={activeTab} 
                onChange={(e) => setActiveTab(e.target.value as Tab)}
                className="bg-slate-800 border border-slate-600 rounded-md px-3 py-2 text-white"
              >
                {availableTabs.map(tab => <option key={tab} value={tab}>{tab}</option>)}
              </select>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto p-4 md:p-8">
        {activeTab === Tab.Home && (
          <section id="beranda" className="animate-fade-in relative">
             <EngineBlueprint />
            <h2 className="text-3xl font-bold font-orbitron mb-6 text-center text-blue-500">Selamat Datang!</h2>
            
            <div className="bg-slate-800/50 p-6 rounded-lg border border-slate-700 shadow-xl">
              <div className="mb-4">
                <button onClick={() => setTermsVisible(!termsVisible)} className="w-full flex justify-between items-center p-3 bg-slate-700 rounded-md hover:bg-slate-600 transition-colors">
                  <span className="font-semibold">Ketentuan & Copyright</span>
                  <ChevronDownIcon className={`w-6 h-6 transition-transform ${termsVisible ? 'rotate-180' : ''}`} />
                </button>
                {termsVisible && (
                  <div onScroll={(e) => handleScroll(e, 'terms')} className="mt-2 p-4 bg-slate-900 rounded-md max-h-48 overflow-y-auto border border-slate-600">
                    <h3 className="text-lg font-bold text-yellow-400">Perlindungan Hukum & Copyright</h3>
                    <p className="mt-2 text-sm text-slate-300">Aplikasi "Racaca Otomodif Machine 1.0" dan seluruh konten, fitur, serta fungsionalitasnya (termasuk namun tidak terbatas pada semua informasi, perangkat lunak, teks, tampilan, gambar, video, dan audio, serta desain, pemilihan, dan pengaturannya), dimiliki oleh "Racaca Studio", pemberi lisensinya, atau penyedia materi lainnya dan dilindungi oleh undang-undang hak cipta, merek dagang, paten, rahasia dagang, dan kekayaan intelektual atau hak kepemilikan lainnya di Indonesia dan internasional.</p>
                    <p className="mt-2 text-sm text-slate-300">Pengguna tidak boleh menyalin, mendistribusikan, memodifikasi, membuat karya turunan, menampilkan secara publik, melakukan secara publik, menerbitkan ulang, mengunduh, menyimpan, atau mengirimkan materi apa pun di aplikasi kami, kecuali untuk penggunaan pribadi dan non-komersial Anda sendiri. Segala bentuk duplikasi, penyalinan, atau pembajakan tanpa izin tertulis dari Racaca Studio akan dikenakan sanksi hukum yang berlaku.</p>
                    <p className="mt-2 text-sm text-slate-300">©{new Date().getFullYear()} Racaca Studio. All Rights Reserved.</p>
                  </div>
                )}
              </div>

              <div className="mb-6">
                <button onClick={() => setHowToVisible(!howToVisible)} className="w-full flex justify-between items-center p-3 bg-slate-700 rounded-md hover:bg-slate-600 transition-colors">
                  <span className="font-semibold">Tata Cara Penggunaan</span>
                  <ChevronDownIcon className={`w-6 h-6 transition-transform ${howToVisible ? 'rotate-180' : ''}`} />
                </button>
                {howToVisible && (
                  <div onScroll={(e) => handleScroll(e, 'howTo')} className="mt-2 p-4 bg-slate-900 rounded-md max-h-64 overflow-y-auto border border-slate-600">
                    <h3 className="text-lg font-bold text-yellow-400">Tata Cara Penggunaan</h3>
                    <div className="mt-2 space-y-4 text-sm text-slate-300">
                        <div>
                            <h4 className="font-semibold text-slate-100">Langkah Awal:</h4>
                            <ul className="list-disc list-inside mt-1 space-y-1 pl-2">
                                <li>Baca "Ketentuan & Copyright" dan panduan ini sampai selesai.</li>
                                <li>Centang kotak persetujuan di bawah untuk membuka akses.</li>
                                <li>Pindah ke tab <strong>"Menu Utama"</strong>.</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-100">Proses Modifikasi:</h4>
                            <ul className="list-disc list-inside mt-1 space-y-1 pl-2">
                                <li>Pilih <strong>Elemen Modifikasi</strong> yang diinginkan (misal: 'ganti part' atau 're-cat / re-brush / re-paint').</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-100">Alur Modifikasi Part (Ganti/Tambah/Hilangkan):</h4>
                            <ul className="list-disc list-inside mt-1 space-y-1 pl-2">
                                <li><strong>Referensi Part:</strong> Unggah gambar part/aksesoris ATAU masukkan link produk. Jika ingin menghilangkan part, cukup berikan deskripsi.</li>
                                <li><strong>Kendaraan Anda:</strong> Unggah foto kendaraan yang akan dimodifikasi.</li>
                                <li><strong>Proses:</strong> Klik tombol <strong>"Cek Visual"</strong>. AI akan membuat 4 variasi gambar.</li>
                                <li><strong>Simpan & Unduh:</strong> Simpan hasil favorit ke galeri dengan ikon hati (❤️).</li>
                            </ul>
                        </div>
                        <div>
                            <h4 className="font-semibold text-slate-100">Alur Pengecatan Ulang (Re-Cat):</h4>
                            <ul className="list-disc list-inside mt-1 space-y-1 pl-2">
                                <li><strong>Konsep Cat:</strong> Tentukan Jenis Cat dan Gaya Gambar.</li>
                                <li><strong>Referensi Desain:</strong> Unggah gambar referensi ATAU jelaskan desain dalam bentuk teks.</li>
                                <li><strong>Kendaraan Anda:</strong> Unggah foto kendaraan yang akan dicat ulang.</li>
                                <li><strong>Generate Visual:</strong> Klik <strong>"Generate Visualisasi"</strong> untuk melihat 4 konsep desain.</li>
                                <li><strong>Pilih Favorit:</strong> Pilih visualisasi terbaik dengan mengklik ikon bintang (⭐).</li>
                                <li><strong>Buat Pola Cetak:</strong> Setelah memilih, klik <strong>"Buat Pola Desain"</strong> untuk mendapatkan pola 2D yang siap dicetak.</li>
                                <li><strong>Simpan & Unduh:</strong> Unduh pola dan visualisasi yang Anda sukai.</li>
                            </ul>
                        </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="flex items-center space-x-3 p-4 bg-slate-700/50 rounded-lg">
                <input
                  type="checkbox"
                  id="terms-checkbox"
                  checked={termsAccepted}
                  onChange={handleAcceptTerms}
                  disabled={!termsScrolled || !howToScrolled}
                  className="w-5 h-5 accent-yellow-400 disabled:accent-slate-500"
                />
                <label htmlFor="terms-checkbox" className={`transition-colors ${(!termsScrolled || !howToScrolled) ? 'text-slate-500' : 'text-slate-200'}`}>
                  Saya telah membaca dan memahami ketentuan yang berlaku.
                </label>
              </div>
            </div>
          </section>
        )}

        {activeTab === Tab.Main && (
          <section id="menu-utama" className={`transition-opacity duration-500 ${!termsAccepted ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
            {!termsAccepted && (
              <div className="absolute inset-0 bg-slate-900/80 flex items-center justify-center z-20">
                <div className="text-center p-8 bg-slate-800 rounded-lg border border-yellow-400">
                  <WarningIcon className="w-12 h-12 mx-auto text-yellow-400" />
                  <p className="mt-4 text-lg font-semibold">Harap setujui ketentuan di tab 'Beranda' untuk melanjutkan.</p>
                </div>
              </div>
            )}
            {renderMainMenu()}
          </section>
        )}

        {activeTab === Tab.Disclaimer && (
          <section id="disclaimer" className="animate-fade-in bg-slate-800/50 p-8 rounded-lg border border-slate-700 shadow-xl">
              <h2 className="text-3xl font-bold font-orbitron mb-6 text-center text-yellow-400">Disclaimer</h2>
              <div className="space-y-4 text-slate-300 text-center max-w-3xl mx-auto">
                <p>Aplikasi "Racaca Otomodif Machine 1.0" adalah alat bantu visual berbasis kecerdasan buatan (AI) yang bertujuan untuk memberikan gambaran atau mockup modifikasi kendaraan. Hasil yang ditampilkan merupakan interpretasi AI dan mungkin tidak 100% akurat atau identik dengan hasil di dunia nyata.</p>
                <p>Warna, skala, dan detail dapat bervariasi tergantung pada kualitas gambar yang diunggah dan kompleksitas permintaan. Kami tidak bertanggung jawab atas perbedaan antara hasil visualisasi di aplikasi dengan hasil modifikasi fisik.</p>
                <p>Gunakan aplikasi ini sebagai referensi dan inspirasi. Selalu konsultasikan dengan bengkel atau modifikator profesional sebelum melakukan pembelian part atau melakukan modifikasi pada kendaraan Anda.</p>
              </div>
              <footer className="mt-12 text-center text-slate-500">
                <p>©{new Date().getFullYear()} Racaca Otomodif Machine 1.0. All Rights Reserved.</p>
              </footer>
          </section>
        )}
      </main>

      <MemoizedGallery 
        isOpen={isGalleryOpen}
        images={savedImages}
        onClose={() => setIsGalleryOpen(false)}
        onDelete={(id) => setSavedImages(savedImages.filter(img => img.id !== id))}
        onDeleteAll={() => setSavedImages([])}
        onDownload={downloadImage}
      />

      {savedImages.length > 0 && (
        <button onClick={() => setIsGalleryOpen(!isGalleryOpen)} className="fixed bottom-6 right-6 z-40 bg-blue-600 text-white p-4 rounded-full shadow-lg hover:bg-blue-500 transition-transform transform hover:scale-110 animate-fade-in">
          <GalleryIcon className="w-7 h-7" />
          <span className="absolute -top-1 -right-1 bg-yellow-400 text-slate-900 text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center">{savedImages.length}</span>
        </button>
      )}

      <Modal
        isOpen={isResetModalOpen}
        onClose={() => setIsResetModalOpen(false)}
        onConfirm={handleReset}
        title="Atur Ulang?"
        description="Tindakan ini akan menghapus semua gambar dan pengaturan saat ini. Gambar di galeri sementara tidak akan terpengaruh. Anda yakin?"
      />
      
      {/* Fullscreen Image Preview */}
      {fullscreenImageSrc && (
        <div 
          className="fixed inset-0 bg-black/80 z-[100] flex items-center justify-center p-4 animate-fade-in" 
          onClick={() => setFullscreenImageSrc(null)}
        >
          <img 
            src={fullscreenImageSrc} 
            alt="Preview" 
            className="max-w-full max-h-full object-contain rounded-lg shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
          <button 
            onClick={() => setFullscreenImageSrc(null)} 
            className="absolute top-5 right-5 text-white p-2 bg-slate-800/50 rounded-full hover:bg-red-500 transition-colors"
          >
            <XIcon className="w-8 h-8"/>
          </button>
        </div>
      )}
    </div>
  );
};

export default App;
