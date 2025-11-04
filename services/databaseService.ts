// services/databaseService.ts

import { SavedStory } from '../types';

const DB_KEY = 'agentic-story-flow-stories';

/**
 * Loads all saved stories from localStorage.
 */
export const loadStories = (): SavedStory[] => {
  try {
    const storiesJson = localStorage.getItem(DB_KEY);
    if (!storiesJson) {
      return [];
    }
    const stories: SavedStory[] = JSON.parse(storiesJson);
    // Sort by most recent first
    return stories.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (error) {
    console.error("Failed to load stories from localStorage:", error);
    return [];
  }
};

/**
 * Simulates saving the generated story data to a database.
 * This implementation uses browser localStorage for persistence.
 * @param storyData The complete story object to save.
 */
export const saveStory = (storyData: Omit<SavedStory, 'id'|'createdAt'>): SavedStory => {
  const stories = loadStories();
  const newStory: SavedStory = {
    ...storyData,
    id: `story-${Date.now()}`,
    createdAt: new Date().toISOString(),
  };

  stories.unshift(newStory); // Add to the beginning
  
  try {
    localStorage.setItem(DB_KEY, JSON.stringify(stories));
    console.log('--- Story Saved to localStorage ---');
    console.log('Saved data:', newStory);
    return newStory;
  } catch (error) {
    console.error("Failed to save story to localStorage:", error);
    throw error; // Re-throw to be handled by the UI
  }
};

/**
 * Deletes a story from localStorage by its ID.
 */
export const deleteStory = (storyId: string): void => {
  let stories = loadStories();
  stories = stories.filter(story => story.id !== storyId);

  try {
    localStorage.setItem(DB_KEY, JSON.stringify(stories));
    console.log(`--- Story with ID ${storyId} deleted ---`);
  } catch (error) {
    console.error(`Failed to delete story ${storyId} from localStorage:`, error);
    throw error;
  }
};
