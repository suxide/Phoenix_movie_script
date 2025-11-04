import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../providers/AppProvider';

const Navigation: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { resetProjectState } = useApp();

  const handleNavigation = (path: string) => {
    if (path === '/') {
      resetProjectState();
    }
    navigate(path);
  };

  const isActive = (path: string) => location.pathname === path;

  return (
    <nav className="flex space-x-4 mb-6 p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
      <button
        onClick={() => handleNavigation('/')}
        className={`px-4 py-2 rounded-md transition-colors ${
          isActive('/') 
            ? 'bg-purple-600 text-white' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
        }`}
      >
        Gallery
      </button>
      <button
        onClick={() => handleNavigation('/project')}
        className={`px-4 py-2 rounded-md transition-colors ${
          isActive('/project') 
            ? 'bg-purple-600 text-white' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
        }`}
      >
        New Project
      </button>
      <button
        onClick={() => handleNavigation('/prompt')}
        className={`px-4 py-2 rounded-md transition-colors ${
          isActive('/prompt') 
            ? 'bg-purple-600 text-white' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
        }`}
      >
        Prompt
      </button>
      <button
        onClick={() => handleNavigation('/refinement')}
        className={`px-4 py-2 rounded-md transition-colors ${
          isActive('/refinement') 
            ? 'bg-purple-600 text-white' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
        }`}
      >
        Refinement
      </button>
      <button
        onClick={() => handleNavigation('/story')}
        className={`px-4 py-2 rounded-md transition-colors ${
          isActive('/story') 
            ? 'bg-purple-600 text-white' 
            : 'bg-gray-200 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-300 dark:hover:bg-gray-600'
        }`}
      >
        Story Output
      </button>
    </nav>
  );
};

export default Navigation;
