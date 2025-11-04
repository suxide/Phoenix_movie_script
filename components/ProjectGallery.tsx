// components/ProjectGallery.tsx

import React from 'react';
import type { SavedStory } from '../types';
import Button from './ui/Button';
import Card from './ui/Card';

interface ProjectGalleryProps {
  stories: SavedStory[];
  onLoadStory: (storyId: string) => void;
  onDeleteStory: (storyId: string) => void;
  onNewProject: () => void;
}

const StoryCard: React.FC<{ story: SavedStory; onLoad: () => void; onDelete: () => void; }> = ({ story, onLoad, onDelete }) => {
  const formattedDate = new Date(story.createdAt).toLocaleString();
  const thumbnail = story.establishingShot?.imageB64;

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 shadow-lg overflow-hidden flex flex-col transform hover:-translate-y-1 transition-transform duration-300">
      <div className="relative h-48 bg-gray-200 dark:bg-gray-700">
        {thumbnail ? (
          <img src={`data:image/png;base64,${thumbnail}`} alt="Establishing shot" className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <svg className="w-16 h-16 text-gray-400 dark:text-gray-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
        <h3 className="absolute bottom-3 left-4 text-white text-xl font-bold tracking-tight">
          {story.projectConfig.title}
        </h3>
      </div>
      <div className="p-4 flex-grow flex flex-col">
        <p className="text-sm text-gray-500 dark:text-gray-400 flex-grow">
          Saved on: {formattedDate}
        </p>
        <div className="mt-4 flex gap-2">
          <Button onClick={onLoad} size="small" variant="primary" className="flex-1">Load</Button>
          <Button onClick={onDelete} size="small" variant="secondary" className="flex-1">Delete</Button>
        </div>
      </div>
    </div>
  );
};

const ProjectGallery: React.FC<ProjectGalleryProps> = ({ stories, onLoadStory, onDeleteStory, onNewProject }) => {
  return (
    <Card>
      <div className="text-center mb-8">
        <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Your Story Library</h2>
        <p className="mt-2 text-md text-gray-500 dark:text-gray-400">Load a saved project or start a new creative journey.</p>
      </div>

      <div className="flex justify-center mb-8">
        <Button onClick={onNewProject}>
          + Create New Story
        </Button>
      </div>

      {stories.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {stories.map(story => (
            <StoryCard
              key={story.id}
              story={story}
              onLoad={() => onLoadStory(story.id)}
              onDelete={() => onDeleteStory(story.id)}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
          <p className="text-gray-500 dark:text-gray-400">You have no saved stories yet.</p>
          <p className="text-gray-500 dark:text-gray-400">Click "Create New Story" to begin!</p>
        </div>
      )}
    </Card>
  );
};

export default ProjectGallery;
