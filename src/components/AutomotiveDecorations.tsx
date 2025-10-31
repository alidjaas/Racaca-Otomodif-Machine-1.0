import React from 'react';

// A subtle background pattern resembling a futuristic circuit board or tech grid.
export const TechGridPattern: React.FC = () => (
  <div className="absolute inset-0 z-[-1] overflow-hidden pointer-events-none">
    <svg width="100%" height="100%" xmlns='http://www.w3.org/2000/svg'>
      <defs>
        <pattern id='grid' width='30' height='30' patternUnits='userSpaceOnUse'>
          <path d='M 30 0 L 0 0 0 30' fill='none' stroke='rgba(59, 130, 246, 0.05)' strokeWidth='1'/>
        </pattern>
        <pattern id='grid-blue' width='90' height='90' patternUnits='userSpaceOnUse'>
            <rect width='90' height='90' fill='url(#grid)'/>
            <path d='M 90 0 L 0 0 0 90' fill='none' stroke='rgba(59, 130, 246, 0.07)' strokeWidth='1'/>
        </pattern>
      </defs>
      <rect width='100%' height='100%' fill='url(#grid-blue)' />
    </svg>
  </div>
);

// A stylized engine blueprint illustration for backgrounds.
export const EngineBlueprint: React.FC<{ className?: string }> = ({ className }) => (
    <div className={`absolute inset-0 z-[-1] flex items-center justify-center overflow-hidden pointer-events-none ${className}`}>
        <svg width="80%" height="80%" viewBox="0 0 400 400" fill="none" xmlns="http://www.w3.org/2000/svg" className="opacity-5 text-blue-500">
            <path d="M200 110C222.091 110 240 92.0914 240 70C240 47.9086 222.091 30 200 30C177.909 30 160 47.9086 160 70C160 92.0914 177.909 110 200 110Z" stroke="currentColor" strokeWidth="2"/>
            <path d="M120 150H280" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <rect x="140" y="150" width="120" height="120" rx="5" stroke="currentColor" strokeWidth="2"/>
            <path d="M180 150V130H220V150" stroke="currentColor" strokeWidth="2"/>
            <circle cx="200" cy="210" r="25" stroke="currentColor" strokeWidth="2"/>
            <path d="M200 235L200 270" stroke="currentColor" strokeWidth="2"/>
            <path d="M140 180H100C94.4772 180 90 184.477 90 190V230C90 235.523 94.4772 240 100 240H140" stroke="currentColor" strokeWidth="2"/>
            <path d="M260 180H300C305.523 180 310 184.477 310 190V230C310 235.523 305.523 240 300 240H260" stroke="currentColor" strokeWidth="2"/>
            <path d="M110 280H290" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <rect x="120" y="280" width="160" height="40" rx="5" stroke="currentColor" strokeWidth="2"/>
            <path d="M170 320V350H230V320" stroke="currentColor" strokeWidth="2"/>
            <path d="M140 350H260" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            <path d="M160 370H240" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
        </svg>
    </div>
);


// Decorative corner elements for cards
export const CornerBracket: React.FC<{ className?: string; position: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right' }> = ({ className, position }) => {
    const positionClasses = {
        'top-left': 'top-0 left-0',
        'top-right': 'top-0 right-0 transform scale-x-[-1]',
        'bottom-left': 'bottom-0 left-0 transform scale-y-[-1]',
        'bottom-right': 'bottom-0 right-0 transform scale-[-1]',
    }
    return (
        <svg
            className={`absolute ${positionClasses[position]} w-8 h-8 text-yellow-400 opacity-30 pointer-events-none ${className}`}
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
        >
            <polyline points="20 4 4 4 4 20" />
        </svg>
    );
};