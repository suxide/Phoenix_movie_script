// components/ProjectCreationForm.tsx

import React, { useState, useRef } from 'react';
import type { ProjectConfig } from '../types';
import { VIDEO_TYPES, GENRES, STYLES } from '../constants';
import * as geminiService from '../services/geminiService';
import Button from './ui/Button';
import Card from './ui/Card';
import Input from './ui/Input';
import Select from './ui/Select';
import Textarea from './ui/Textarea';
import Loader from './ui/Loader';

interface ProjectCreationFormProps {
  initialConfig: ProjectConfig;
  onSubmit: (config: ProjectConfig, file: File | null) => void;
  onBack: () => void;
}

const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve((reader.result as string).split(',')[1]);
    reader.onerror = (error) => reject(error);
  });

const ICONS = {
    title: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.5L15.232 5.232z" />
        </svg>
    ),
    theme: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
        </svg>
    ),
    genre: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15 5v2m0 4v2m0 4v2M5 5a2 2 0 00-2 2v3a2 2 0 002 2h14a2 2 0 002-2V7a2 2 0 00-2-2H5z" />
        </svg>
    ),
    style: (
        <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
        </svg>
    )
};

const BrainstormButton = ({ fieldName, icon, onClick, isBrainstorming, isGloballyBrainstorming }: { fieldName: string, icon: React.ReactNode, onClick: () => void, isBrainstorming: boolean, isGloballyBrainstorming: boolean }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={isBrainstorming || isGloballyBrainstorming}
    className="p-1 rounded-full text-gray-400 dark:text-gray-500 hover:text-indigo-500 dark:hover:text-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
    aria-label={`Brainstorm ${fieldName}`}
  >
    {isBrainstorming ? (
      <svg className="animate-spin h-4 w-4 text-indigo-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
    ) : (
      icon
    )}
  </button>
);


const ProjectCreationForm: React.FC<ProjectCreationFormProps> = ({ initialConfig, onSubmit, onBack }) => {
  const [config, setConfig] = useState<ProjectConfig>(initialConfig);
  const [customGenre, setCustomGenre] = useState('');
  const [customStyle, setCustomStyle] = useState('');
  const [brainstormingField, setBrainstormingField] = useState<string | null>(null);
  
  // State for "Creative Spark" feature
  const [sparkText, setSparkText] = useState('');
  const [sparkImageFile, setSparkImageFile] = useState<File | null>(null);
  const [sparkImagePreview, setSparkImagePreview] = useState<string | null>(null);
  const [isGeneratingFromSpark, setIsGeneratingFromSpark] = useState(false);
  const sparkFileInputRef = useRef<HTMLInputElement>(null);

  // Helper to process brainstormed ideas from any source
  const processBrainstormedIdea = (idea: Partial<ProjectConfig>) => {
    const genreExists = GENRES.some(g => g.value.toLowerCase() === idea.genre?.toLowerCase());
    const styleExists = STYLES.some(s => s.value.toLowerCase() === idea.style?.toLowerCase());

    // FIX: The 'series' videoType has been removed, so seriesTitle should always be undefined.
    const newConfig: Partial<ProjectConfig> = {
      ...idea,
      seriesTitle: undefined,
      genre: idea.genre && genreExists ? idea.genre.toLowerCase() : 'custom',
      style: idea.style && styleExists ? idea.style.toLowerCase() : 'custom',
    };
    
    setConfig(prev => ({ ...prev, ...newConfig }));

    if (idea.genre && !genreExists) setCustomGenre(idea.genre); else setCustomGenre('');
    if (idea.style && !styleExists) setCustomStyle(idea.style); else setCustomStyle('');
  };

  const handleGenerateFromSpark = async () => {
    setIsGeneratingFromSpark(true);
    try {
        const newSeed = Math.floor(Math.random() * 1000000);
        let idea: Partial<ProjectConfig>;

        if (sparkText.trim() || sparkImageFile) {
            // Logic for generating from a specific spark
            let sparkImageData: { data: string; mimeType: string } | null = null;
            if (sparkImageFile) {
                const base64Data = await fileToBase64(sparkImageFile);
                sparkImageData = { data: base64Data, mimeType: sparkImageFile.type };
            }
            
            idea = await geminiService.generateProjectConfigFromSpark(
                sparkText,
                sparkImageData,
                { videoType: config.videoType },
                newSeed
            );
        } else {
            // Logic for generating a random idea if no spark is provided
            // FIX: The 'commercial' videoType has been removed, so product-related logic is no longer needed.
            idea = await geminiService.generateProjectIdea(
                { 
                    videoType: config.videoType,
                    product: undefined
                },
                newSeed
            );
        }
        
        processBrainstormedIdea(idea);

    } catch (error) {
        console.error("Failed to generate project idea:", error);
        alert("Could not generate a project idea. Please try again.");
    } finally {
        setIsGeneratingFromSpark(false);
    }
  };

  const handleBrainstormField = async (fieldName: 'title' | 'theme' | 'genre' | 'style') => {
      setBrainstormingField(fieldName);
      try {
        const newSeed = Math.floor(Math.random() * 1000000);
        const idea = await geminiService.generateFieldIdea(fieldName, config, newSeed);
        
        if (fieldName === 'genre' || fieldName === 'style') {
            const options = fieldName === 'genre' ? GENRES : STYLES;
            const exists = options.some(o => o.value.toLowerCase() === idea.toLowerCase());
            if (exists) {
                setConfig(prev => ({ ...prev, [fieldName]: idea.toLowerCase() }));
                if (fieldName === 'genre') setCustomGenre(''); else setCustomStyle('');
            } else {
                setConfig(prev => ({ ...prev, [fieldName]: 'custom' }));
                if (fieldName === 'genre') setCustomGenre(idea); else setCustomStyle(idea);
            }
        } else {
          setConfig(prev => ({ ...prev, [fieldName]: idea }));
        }

      } catch (error) {
        console.error(`Failed to brainstorm ${fieldName}:`, error);
        alert(`Could not generate an idea for ${fieldName}. Please try again.`);
      } finally {
        setBrainstormingField(null);
      }
    };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    if (name === 'genre' && value !== 'custom') setCustomGenre('');
    if (name === 'style' && value !== 'custom') setCustomStyle('');
    setConfig(prev => ({ ...prev, [name]: value }));
  };
  
  const handleVideoTypeChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newVideoType = e.target.value as ProjectConfig['videoType'];
    // FIX: The 'commercial' videoType has been removed, so there is no associated media to clear.
    setConfig(prev => ({ ...prev, videoType: newVideoType }));
  };
  
  const handleSparkMediaChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type.startsWith('image/')) {
        setSparkImageFile(file);
        if (sparkImagePreview) {
            URL.revokeObjectURL(sparkImagePreview);
        }
        setSparkImagePreview(URL.createObjectURL(file));
    } else if (file) {
      alert("Unsupported file type. Please upload an image (PNG, JPG, etc).");
    }
  };

  const clearSparkMedia = () => {
    setSparkImageFile(null);
    if (sparkImagePreview) {
        URL.revokeObjectURL(sparkImagePreview);
    }
    setSparkImagePreview(null);
    if (sparkFileInputRef.current) {
        sparkFileInputRef.current.value = "";
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if ((config.genre === 'custom' && !customGenre.trim()) || (config.style === 'custom' && !customStyle.trim())) {
      alert('Please enter a name for your custom genre and/or style.');
      return;
    }
    const finalConfig: ProjectConfig = {
      ...config,
      genre: config.genre === 'custom' ? customGenre : config.genre,
      style: config.style === 'custom' ? customStyle : config.style,
    };
    onSubmit(finalConfig, null);
  };
  
  const isGenerating = isGeneratingFromSpark || !!brainstormingField;

  return (
    <div className="space-y-8">
      <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white">Create Your Project</h2>
          <p className="mt-2 text-md text-gray-500 dark:text-gray-400">Start with a spark of an idea, and let AI build the foundation.</p>
      </div>

      <Card className="bg-gradient-to-br from-indigo-50 dark:from-indigo-900/30 via-white dark:via-gray-800 to-purple-50 dark:to-purple-900/30 border-indigo-200 dark:border-indigo-800">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
          <div className="space-y-4">
              <Textarea
                label="Your Creative Spark"
                id="sparkText"
                value={sparkText}
                onChange={(e) => setSparkText(e.target.value)}
                placeholder="A word, a phrase, a concept... or leave blank for a surprise idea!"
                disabled={isGenerating}
              />
              <div>
                  <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
                      ...or an Image Spark
                  </label>
                  {sparkImagePreview ? (
                      <div className="relative group bg-gray-200 dark:bg-gray-900 rounded-lg">
                          <img src={sparkImagePreview} alt="Spark preview" className="w-full h-auto max-h-48 object-contain rounded-md" />
                          <button type="button" onClick={clearSparkMedia} disabled={isGenerating} className="absolute top-2 right-2 bg-black bg-opacity-60 text-white rounded-full p-1.5 hover:bg-opacity-80 transition-opacity opacity-0 group-hover:opacity-100 focus:opacity-100" aria-label="Remove image">
                              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                          </button>
                      </div>
                  ) : (
                      <div className="flex justify-center px-6 py-4 border-2 border-gray-300 dark:border-gray-600 border-dashed rounded-md cursor-pointer hover:border-indigo-500 transition-colors" onClick={() => !isGenerating && sparkFileInputRef.current?.click()} onKeyDown={(e) => !isGenerating && (e.key === 'Enter' || e.key === ' ') && sparkFileInputRef.current?.click()} role="button" tabIndex={0} aria-label="Upload an image spark">
                          <div className="space-y-1 text-center"><svg className="mx-auto h-10 w-10 text-gray-400 dark:text-gray-500" stroke="currentColor" fill="none" viewBox="0 0 48 48" aria-hidden="true"><path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" /></svg><p className="text-xs text-gray-600 dark:text-gray-500">Upload Image</p></div>
                          <input ref={sparkFileInputRef} id="spark-media-upload" name="spark-media-upload" type="file" className="sr-only" onChange={handleSparkMediaChange} accept="image/*" disabled={isGenerating} />
                      </div>
                  )}
              </div>
          </div>
          <div className="text-center self-center">
            <Button type="button" onClick={handleGenerateFromSpark} disabled={isGenerating} variant="primary">
              <span className="flex items-center text-lg">
                {isGeneratingFromSpark ? 'Generating...' : '✨ Generate Project from Spark'}
              </span>
            </Button>
            {isGeneratingFromSpark && <div className="mt-4"><Loader message="AI is brainstorming..." /></div>}
          </div>
        </div>
      </Card>
      
      <form onSubmit={handleSubmit} className={`space-y-8 transition-opacity duration-300 ${isGenerating ? 'opacity-50 pointer-events-none' : 'opacity-100'}`}>
        <fieldset disabled={isGenerating}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-6 border-t border-gray-200 dark:border-gray-700">
            <Select label="Video Type" id="videoType" name="videoType" value={config.videoType} onChange={handleVideoTypeChange}>
              {VIDEO_TYPES.map(type => <option key={type} value={type}>{type.replace(/_/g, ' ')}</option>)}
            </Select>
            
            {/* FIX: Removed block for 'series' videoType as it is no longer supported. */}
            
            {/* FIX: Simplified class from conditional to static as 'series' type is removed. */}
            <div className={'md:col-span-2'}>
              <div className="flex justify-between items-center mb-2">
                  {/* FIX: Simplified label as 'series' and 'commercial' types are removed. */}
                  <label htmlFor="title" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Title</label>
                  <BrainstormButton fieldName="title" icon={ICONS.title} onClick={() => handleBrainstormField('title')} isBrainstorming={brainstormingField === 'title'} isGloballyBrainstorming={isGeneratingFromSpark} />
              </div>
              <input id="title" name="title" value={config.title} onChange={handleChange} required placeholder="e.g., The Last Starfall" className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm px-4 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
            
            <div className="md:col-span-2">
              <div className="flex justify-between items-center mb-2">
                  {/* FIX: Simplified label as 'commercial' type is removed. */}
                  <label htmlFor="theme" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Theme</label>
                  <BrainstormButton fieldName="theme" icon={ICONS.theme} onClick={() => handleBrainstormField('theme')} isBrainstorming={brainstormingField === 'theme'} isGloballyBrainstorming={isGeneratingFromSpark} />
              </div>
              <textarea id="theme" name="theme" value={config.theme} onChange={handleChange} required rows={4} placeholder="e.g., A lone astronaut discovers a secret that could change humanity." className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm px-4 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500" />
            </div>
          
            <div>
              <div className="flex justify-between items-center mb-2">
                  <label htmlFor="genre" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Genre</label>
                  <BrainstormButton fieldName="genre" icon={ICONS.genre} onClick={() => handleBrainstormField('genre')} isBrainstorming={brainstormingField === 'genre'} isGloballyBrainstorming={isGeneratingFromSpark} />
              </div>
              <select id="genre" name="genre" value={config.genre} onChange={handleChange} className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm px-4 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
                {GENRES.map(g => <option key={g.value} value={g.value}>{g.label}{g.popular ? ' ✨' : ''}</option>)}
              </select>
              {config.genre === 'custom' && (
                <div className="mt-2">
                  <Input label="Custom Genre Name" id="customGenre" name="customGenre" value={customGenre} onChange={(e) => setCustomGenre(e.target.value)} required placeholder="e.g., Space Western" />
                </div>
              )}
            </div>
            
            <div>
               <div className="flex justify-between items-center mb-2">
                  <label htmlFor="style" className="block text-sm font-medium text-gray-700 dark:text-gray-300">Style</label>
                  <BrainstormButton fieldName="style" icon={ICONS.style} onClick={() => handleBrainstormField('style')} isBrainstorming={brainstormingField === 'style'} isGloballyBrainstorming={isGeneratingFromSpark} />
              </div>
              <select id="style" name="style" value={config.style} onChange={handleChange} className="w-full bg-gray-100 dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm px-4 py-2 text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500">
                {STYLES.map(s => <option key={s.value} value={s.value}>{s.label}{s.popular ? ' ✨' : ''}</option>)}
              </select>
              {config.style === 'custom' && (
                <div className="mt-2">
                  <Input label="Custom Style Name" id="customStyle" name="customStyle" value={customStyle} onChange={(e) => setCustomStyle(e.target.value)} required placeholder="e.g., Claymation" />
                </div>
              )}
            </div>
            
            <div className="md:col-span-2">
              <Input label="Target Length (minutes)" id="length" name="length" type="number" min="1" value={config.length} onChange={handleChange} required />
            </div>
          </div>
        </fieldset>

        <div className="flex justify-between items-center pt-6 border-t border-gray-200 dark:border-gray-700">
          <Button type="button" variant="secondary" onClick={onBack} disabled={isGenerating}>
            <span className="flex items-center space-x-2">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
              </svg>
              <span>Back to Library</span>
            </span>
          </Button>
          <Button type="submit" disabled={isGenerating}>
            <span className="flex items-center space-x-2">
              <span>Next: Define Your Story</span>
              <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 5l7 7m0 0l-7 7m7-7H3" />
              </svg>
            </span>
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ProjectCreationForm;
