

import React, { useState } from 'react';
import Button from './ui/Button';
import Card from './ui/Card';
import { ProjectConfig } from '../types';
import * as geminiService from '../services/geminiService';

interface PromptInputProps {
  onSubmit: (prompt: string) => void;
  onBack: () => void;
  projectConfig: ProjectConfig;
  userPrompt: string;
  onUserPromptChange: (prompt: string) => void;
}

const PromptInput: React.FC<PromptInputProps> = ({ 
  onSubmit, 
  onBack, 
  projectConfig, 
  userPrompt, 
  onUserPromptChange,
}) => {
  const [isBrainstorming, setIsBrainstorming] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (userPrompt.trim()) {
      onSubmit(userPrompt);
    }
  };

  const handleBrainstorm = async () => {
    setIsBrainstorming(true);
    try {
      const newSeed = Math.floor(Math.random() * 1000000);
      const idea = await geminiService.brainstormStoryIdea(projectConfig, newSeed);
      onUserPromptChange(idea);
    } catch (error) {
      console.error("Failed to brainstorm story idea:", error);
    } finally {
      setIsBrainstorming(false);
    }
  };

  return (
    <Card>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white text-center">✨ Step 2: Craft Your Story Vision</h2>
          <p className="text-sm text-gray-600 dark:text-gray-400 text-center mt-2">
            Share your creative spark. Our AI will transform it into a cinematic masterpiece.
          </p>
        </div>
        
        <div>
          <div className="flex justify-between items-center mb-3">
            <label htmlFor="user-prompt" className="block text-base font-semibold text-gray-700 dark:text-gray-300">
              🎬 Your Story Premise
            </label>
            <Button
              type="button"
              variant="secondary"
              size="small"
              onClick={handleBrainstorm}
              disabled={isBrainstorming}
            >
              <span className="flex items-center">
                <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${isBrainstorming ? 'animate-spin' : ''} mr-2`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
                </svg>
                {isBrainstorming ? 'Generating...' : '💡 Brainstorm with AI'}
              </span>
            </Button>
          </div>
          <textarea
            id="user-prompt"
            value={userPrompt}
            onChange={(e) => onUserPromptChange(e.target.value)}
            placeholder="Examples:&#10;• A lonely robot discovers music and learns what it means to feel alive&#10;• Two rival chefs must collaborate to save their neighborhood from corporate takeover&#10;• In a world where memories can be stolen, a thief discovers she's been stealing her own past&#10;&#10;One sentence is enough—we'll handle the rest."
            rows={7}
            className="w-full bg-gray-50 dark:bg-gray-700 border-2 border-gray-300 dark:border-gray-600 rounded-lg shadow-sm px-4 py-3 text-gray-900 dark:text-white placeholder-gray-500 dark:placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
          />
          <p className="text-xs text-gray-500 dark:text-gray-400 mt-2 italic">
            💡 Pro tip: Focus on the emotional core and key conflict. We'll add the cinematic details.
          </p>
        </div>

        <div className="flex justify-between items-center pt-4">
          <Button type="button" variant="secondary" onClick={onBack}>
            <span className="flex items-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back</span>
            </span>
          </Button>
          <Button type="submit">
            <span className="flex items-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>Start Agentic Refinement</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </span>
          </Button>
        </div>
      </form>
    </Card>
  );
};

export default PromptInput;