import React from 'react';
import { ChevronDownIcon } from './icons';

interface DropdownProps {
  label: string;
  selectedValue: string;
  options: string[];
  onSelect: (value: string) => void;
  placeholder: string;
}

export const Dropdown: React.FC<DropdownProps> = ({ label, selectedValue, options, onSelect, placeholder }) => {
  return (
    <div className="w-full">
      <label className="block text-md font-semibold text-slate-200 mb-2">{label}</label>
      <div className="relative">
        <select
          value={selectedValue}
          onChange={(e) => onSelect(e.target.value)}
          className="w-full appearance-none bg-slate-700 border border-slate-600 rounded-md p-3 text-slate-200 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition"
        >
          <option value="" disabled>{placeholder}</option>
          {options.map(option => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-slate-400">
          <ChevronDownIcon className="w-5 h-5" />
        </div>
      </div>
    </div>
  );
};
