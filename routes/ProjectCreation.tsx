import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../providers/AppProvider';
import ProjectCreationForm from '../components/ProjectCreationForm';

const ProjectCreation: React.FC = () => {
  const navigate = useNavigate();
  const { projectConfig, handleProjectSubmit, handleStartNewProject } = useApp();

  useEffect(() => {
    if (!projectConfig) {
      handleStartNewProject();
    }
  }, [projectConfig, handleStartNewProject]);

  const handleSubmit = async (config: any, file: File | null) => {
    await handleProjectSubmit(config, file);
    navigate('/prompt');
  };

  if (!projectConfig) {
    return (
      <div className="min-h-[calc(100vh-120px)] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-gray-300 dark:border-zinc-800 border-t-amber-500 rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-zinc-500 text-sm">Initializing project...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-120px)]">
      {/* Workflow Header */}
      <div className="border-b border-gray-200 dark:border-zinc-800/50 bg-white/30 dark:bg-zinc-900/30 backdrop-blur-sm">
        <div className="max-w-full px-8 py-5">
          <div className="flex items-center justify-between">
            {/* Left: Breadcrumb */}
            <div className="flex items-center space-x-4">
              <button
                onClick={() => navigate('/')}
                className="flex items-center space-x-2 text-gray-600 dark:text-zinc-500 hover:text-gray-900 dark:hover:text-white transition-colors group"
              >
                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 group-hover:-translate-x-1 transition-transform" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                </svg>
                <span className="text-sm font-medium">Project Library</span>
              </button>
              
              <div className="h-4 w-px bg-gray-300 dark:bg-zinc-800"></div>
              
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 bg-amber-500/10 dark:bg-amber-500/10 rounded-lg flex items-center justify-center border border-amber-500/30">
                  <span className="text-amber-500 font-bold text-sm">1</span>
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900 dark:text-white">Project Setup</h1>
                  <p className="text-xs text-gray-600 dark:text-zinc-500 -mt-0.5">Configure foundation settings</p>
                </div>
              </div>
            </div>

            {/* Right: Progress Indicator */}
            <div className="flex items-center space-x-2">
              <div className="flex items-center space-x-1.5">
                <div className="w-2 h-2 rounded-full bg-amber-500"></div>
                <div className="w-2 h-2 rounded-full bg-gray-300 dark:bg-zinc-800"></div>
                <div className="w-2 h-2 rounded-full bg-gray-300 dark:bg-zinc-800"></div>
              </div>
              <span className="text-xs text-gray-600 dark:text-zinc-500 ml-2">Step 1 of 3</span>
            </div>
          </div>
        </div>
      </div>

      {/* Form Content */}
      <div className="max-w-4xl mx-auto px-8 py-8">
        <ProjectCreationForm
          initialConfig={projectConfig}
          onSubmit={handleSubmit}
          onBack={() => navigate('/')}
        />
      </div>
    </div>
  );
};

export default ProjectCreation;
