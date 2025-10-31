import React, { useState, useEffect } from 'react';
import { UploadIcon, XIcon } from './icons';

interface ImageUploaderProps {
  id: string;
  title?: string;
  description?: string;
  imageFile: File | null;
  onImageChange: (file: File | null) => void;
}

export const ImageUploader: React.FC<ImageUploaderProps> = ({ id, title, description, imageFile, onImageChange }) => {
  const [preview, setPreview] = useState<string | null>(null);

  useEffect(() => {
    if (!imageFile) {
      setPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(imageFile);
    setPreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [imageFile]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImageChange(e.target.files[0]);
    }
  };

  const removeImage = () => {
    onImageChange(null);
  };

  return (
    <>
      {title && <h3 className="text-xl font-bold font-orbitron text-yellow-400 mb-2">{title}</h3>}
      {description && <p className="text-sm text-slate-400 mb-4">{description}</p>}
      
      <div className="relative flex-grow flex items-center justify-center border-2 border-dashed border-slate-600 rounded-lg p-4 transition-colors hover:border-blue-500 min-h-[150px]">
        {!preview ? (
          <label htmlFor={id} className="cursor-pointer text-center">
            <UploadIcon className="w-12 h-12 mx-auto text-slate-500 mb-2" />
            <span className="text-blue-400 font-semibold">Pilih gambar</span>
            <p className="text-xs text-slate-500">PNG, JPG, WEBP</p>
            <input id={id} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
          </label>
        ) : (
          <div className="relative w-full h-full">
            <img src={preview} alt="Preview" className="w-full h-full object-contain max-h-48" />
            <button
              onClick={removeImage}
              className="absolute top-2 right-2 p-1 bg-slate-900/70 text-white rounded-full hover:bg-red-500"
            >
              <XIcon className="w-5 h-5" />
            </button>
          </div>
        )}
      </div>
    </>
  );
};