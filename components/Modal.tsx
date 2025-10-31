
import React from 'react';
import { WarningIcon } from './icons';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: string;
}

export const Modal: React.FC<ModalProps> = ({ isOpen, onClose, onConfirm, title, description }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-slate-800 rounded-lg shadow-xl p-6 border border-yellow-400 max-w-sm w-full animate-fade-in-up" onClick={(e) => e.stopPropagation()}>
        <div className="flex flex-col items-center text-center">
            <div className="p-3 bg-yellow-400/10 rounded-full mb-4">
                <WarningIcon className="w-10 h-10 text-yellow-400" />
            </div>
            <h3 className="text-lg font-bold font-orbitron text-white">{title}</h3>
            <p className="text-sm text-slate-400 mt-2 mb-6">{description}</p>
        </div>
        <div className="flex justify-center space-x-4">
          <button onClick={onClose} className="px-6 py-2 rounded-md bg-slate-600 hover:bg-slate-500 text-white font-semibold transition-colors">
            Batal
          </button>
          <button onClick={onConfirm} className="px-6 py-2 rounded-md bg-red-600 hover:bg-red-500 text-white font-semibold transition-colors">
            Ya, Lanjutkan
          </button>
        </div>
      </div>
    </div>
  );
};
