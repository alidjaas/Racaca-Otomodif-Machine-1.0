
import React, { useState } from 'react';
import { GeneratedImage } from '../types';
import { DownloadIcon, TrashIcon, XIcon } from './icons';
import { Modal } from './Modal';

interface GalleryProps {
  isOpen: boolean;
  images: GeneratedImage[];
  onClose: () => void;
  onDelete: (id: string) => void;
  onDeleteAll: () => void;
  onDownload: (src: string, id: string) => void;
}

export const Gallery: React.FC<GalleryProps> = ({ isOpen, images, onClose, onDelete, onDeleteAll, onDownload }) => {
  const [isDeleteAllModalOpen, setIsDeleteAllModalOpen] = useState(false);

  const handleDeleteAll = () => {
    onDeleteAll();
    setIsDeleteAllModalOpen(false);
  }

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 bg-black/60 z-40" onClick={onClose}></div>
      <div className="fixed top-0 right-0 h-full w-full max-w-md bg-slate-800 shadow-2xl z-50 transform transition-transform duration-300 ease-in-out translate-x-0 flex flex-col border-l-2 border-yellow-400">
        <div className="p-4 flex justify-between items-center border-b border-slate-700 bg-slate-900">
          <h2 className="text-xl font-bold font-orbitron text-yellow-400">Galeri Sementara</h2>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white">
            <XIcon className="w-6 h-6" />
          </button>
        </div>
        
        {images.length === 0 ? (
          <div className="flex-grow flex items-center justify-center text-slate-500">
            <p>Klik ikon hati untuk menyimpan gambar disini.</p>
          </div>
        ) : (
          <div className="flex-grow overflow-y-auto p-4">
            <div className="grid grid-cols-2 gap-4">
              {images.map((image) => (
                <div key={image.id} className="group relative rounded-lg overflow-hidden">
                  <img src={image.src} alt="Saved" className="w-full h-auto object-cover aspect-square" />
                  <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center space-x-3">
                    <button onClick={() => onDownload(image.src, image.id)} className="p-2 rounded-full bg-slate-900/70 text-white hover:bg-blue-500 transition-colors">
                      <DownloadIcon className="w-5 h-5" />
                    </button>
                    <button onClick={() => onDelete(image.id)} className="p-2 rounded-full bg-slate-900/70 text-white hover:bg-red-500 transition-colors">
                      <TrashIcon className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {images.length > 0 && (
          <div className="p-4 border-t border-slate-700">
            <button 
                onClick={() => setIsDeleteAllModalOpen(true)}
                className="w-full py-2 bg-red-600 text-white font-semibold rounded-lg hover:bg-red-500 transition-colors flex items-center justify-center"
            >
              <TrashIcon className="w-5 h-5 mr-2" />
              Hapus Semua
            </button>
          </div>
        )}
      </div>

      <Modal
        isOpen={isDeleteAllModalOpen}
        onClose={() => setIsDeleteAllModalOpen(false)}
        onConfirm={handleDeleteAll}
        title="Hapus Semua Gambar?"
        description="Apakah Anda yakin ingin menghapus semua gambar dari galeri sementara? Tindakan ini tidak dapat diurungkan."
      />
    </>
  );
};
