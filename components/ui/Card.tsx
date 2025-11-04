
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

const Card: React.FC<CardProps> = ({ children, className = '' }) => {
  return (
    <div className={`bg-white dark:bg-zinc-900 border border-gray-200 dark:border-zinc-800 rounded-lg shadow-2xl shadow-gray-200/50 dark:shadow-black/20 p-6 sm:p-8 ${className}`}>
      {children}
    </div>
  );
};

export default Card;