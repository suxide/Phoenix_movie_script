
import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
  variant?: 'primary' | 'secondary' | 'outline';
  size?: 'normal' | 'small' | 'sm';
}

const Button: React.FC<ButtonProps> = ({ children, variant = 'primary', size = 'normal', className = '', ...props }) => {
  const baseClasses = 'font-semibold rounded-md focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-white dark:focus:ring-offset-gray-900 transition-all duration-200 ease-in-out disabled:opacity-50 disabled:cursor-not-allowed';
  
  const sizeClasses = {
    normal: 'px-6 py-3',
    small: 'px-3 py-1 text-sm',
    sm: 'px-3 py-1 text-sm',
  };

  const variantClasses = {
    primary: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:from-amber-600 hover:to-orange-600 focus:ring-amber-500/50 shadow-lg shadow-amber-500/20 hover:shadow-xl hover:shadow-amber-500/30',
    secondary: 'bg-zinc-800 text-white hover:bg-zinc-700 border border-zinc-700 focus:ring-zinc-600',
    outline: 'border border-zinc-700 text-zinc-300 bg-zinc-900/50 hover:bg-zinc-800 hover:border-zinc-600 focus:ring-zinc-600',
  };

  return (
    <button className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`} {...props}>
      {children}
    </button>
  );
};

export default Button;