import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../providers/AppProvider';
import ProjectGallery from '../components/ProjectGallery';

const Gallery: React.FC = () => {
  const navigate = useNavigate();
  const { stories, handleLoadStory, handleDeleteStory, handleStartNewProject } = useApp();

  const handleNewProject = () => {
    handleStartNewProject();
    navigate('/project');
  };

  const handleLoad = (storyId: string) => {
    handleLoadStory(storyId);
    navigate('/story');
  };

  if (stories.length === 0) {
    return (
      <div className="min-h-[calc(100vh-120px)] flex items-center justify-center p-8">
        <div className="max-w-2xl w-full text-center">
          {/* Empty State Icon */}
          <div className="mb-8 flex justify-center">
            <div className="relative">
              <div className="w-32 h-32 bg-gray-200 dark:bg-zinc-900/50 border-2 border-dashed border-gray-300 dark:border-zinc-800 rounded-2xl flex items-center justify-center backdrop-blur-sm">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16 text-gray-400 dark:text-zinc-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M7 4v16M17 4v16M3 8h4m10 0h4M3 12h18M3 16h4m10 0h4M4 20h16a1 1 0 001-1V5a1 1 0 00-1-1H4a1 1 0 00-1 1v14a1 1 0 001 1z" />
                </svg>
              </div>
              <div className="absolute -top-2 -right-2 w-8 h-8 bg-gradient-to-br from-amber-500 to-orange-500 rounded-lg flex items-center justify-center shadow-lg shadow-amber-500/30">
                <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
              </div>
            </div>
          </div>

          {/* Empty State Text */}
          <div className="mb-10">
            <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-3 tracking-tight">
              No Projects Yet
            </h2>
            <p className="text-lg text-gray-600 dark:text-zinc-400 max-w-md mx-auto leading-relaxed">
              Start your first cinematic story with our AI-powered production suite. Create professional scripts ready for video generation.
            </p>
          </div>

          {/* Create Button */}
          <button
            onClick={handleNewProject}
            className="group inline-flex items-center px-8 py-4 bg-gradient-to-r from-amber-500 via-orange-500 to-red-500 text-white text-base font-semibold rounded-xl hover:shadow-2xl hover:shadow-amber-500/30 transition-all duration-300 transform hover:scale-105"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 mr-2.5 group-hover:rotate-90 transition-transform duration-300" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
            </svg>
            New Project
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[calc(100vh-120px)]">
      {/* Project Library Header */}
      <div className="border-b border-gray-200 dark:border-zinc-800/50 bg-gray-100 dark:bg-zinc-900/30 backdrop-blur-sm">
        <div className="max-w-full px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-gray-200 dark:bg-zinc-800/50 rounded-lg flex items-center justify-center border border-gray-300 dark:border-zinc-700/50">
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 text-gray-500 dark:text-zinc-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  </svg>
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Project Library</h2>
                  <p className="text-sm text-gray-600 dark:text-zinc-500">{stories.length} {stories.length === 1 ? 'project' : 'projects'}</p>
                </div>
              </div>
            </div>
            <button
              onClick={handleNewProject}
              className="inline-flex items-center px-5 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-semibold rounded-lg hover:shadow-xl hover:shadow-amber-500/20 transition-all duration-200 transform hover:scale-105"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M12 4v16m8-8H4" />
              </svg>
              New Project
            </button>
          </div>
        </div>
      </div>

      {/* Project Grid */}
      <div className="max-w-full px-8 py-8">
        <ProjectGallery
          stories={stories}
          onLoadStory={handleLoad}
          onDeleteStory={handleDeleteStory}
          onNewProject={handleNewProject}
        />
      </div>
    </div>
  );
};

export default Gallery;
