import React from 'react';
import { CornerBracket } from './AutomotiveDecorations';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className }) => {
  return (
    <div className={`relative bg-slate-800/50 p-6 rounded-lg border border-slate-700 shadow-lg flex flex-col ${className}`}>
      <CornerBracket position="top-left" />
      <CornerBracket position="top-right" />
      <CornerBracket position="bottom-left" />
      <CornerBracket position="bottom-right" />
      {children}
    </div>
  );
};
