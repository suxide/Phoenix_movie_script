import React from 'react';

interface SheetLoaderProps {
  message?: string;
}

const SheetLoader: React.FC<SheetLoaderProps> = ({ message = "Generating character sheet..." }) => {
  return (
    <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center rounded-lg">
      {/* Simple spinner */}
      <div className="relative w-16 h-16 mb-4">
        <div className="absolute inset-0 border-4 border-gray-600 rounded-full"></div>
        <div className="absolute inset-0 border-4 border-transparent border-t-white rounded-full animate-spin"></div>
      </div>

      {/* Message */}
      <p className="text-white font-medium text-lg">{message}</p>
    </div>
  );
};

export default SheetLoader;