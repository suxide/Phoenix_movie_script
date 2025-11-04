import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { ProjectConfig, IterationLog, Character, Episode, EpisodePlan, VisualAsset, KeyObject, SavedStory } from '../types';
import * as geminiService from '../services/geminiService';
import * as databaseService from '../services/databaseService';
import { generateSheet } from '../services/characterSheetGenerator';
import { INITIAL_PROJECT_CONFIG } from '../constants';

type Theme = 'light' | 'dark';

interface AppContextType {
  // State
  stories: SavedStory[];
  projectConfig: ProjectConfig | null;
  characters: Character[];
  userPrompt: string;
  enhancedPrompt: string;
  isLoading: boolean;
  loadingMessage: string;
  storyModel: Episode | null;
  finalPlan: EpisodePlan | null;
  iterationLogs: IterationLog[];
  error: string | null;
  theme: Theme;
  establishingShot: VisualAsset | null;
  stylePalette: VisualAsset | null;
  keyObject: KeyObject | null;
  isAwaitingVPApproval: boolean;
  seed: number;
  apiKeySelected: boolean | null;

  // Actions
  handleStartNewProject: () => void;
  handleProjectSubmit: (config: ProjectConfig, productImageFile: File | null) => Promise<void>;
  handlePromptSubmit: (prompt: string) => Promise<void>;
  handleSaveStory: () => boolean;
  handleDeleteStory: (storyId: string) => void;
  handleLoadStory: (storyId: string) => void;
  handleCharacterUpdate: (updatedCharacter: Character) => void;
  handleEnhancedPromptUpdate: (newPrompt: string) => void;
  setUserPrompt: (prompt: string) => void;
  handleRegenerateCharacterDetails: (characterName: string) => Promise<void>;
  handleReplaceFace: (characterName: string, file: File) => Promise<void>;
  handleSyncCharacterDetails: (characterName: string) => Promise<void>;
  handleGenerateCharacterSheet: (characterName: string) => Promise<void>;
  runFinalization: () => Promise<void>;
  handleRegenerateAsset: (assetName: 'establishingShot' | 'stylePalette' | 'keyObject', generatorFn: () => Promise<VisualAsset | KeyObject>) => Promise<void>;
  updateSceneState: (actIndex: number, sceneIndex: number, updates: object) => void;
  handleUpdateSceneScript: (actIndex: number, sceneIndex: number, newScript: string) => void;
  handleRegenerateSceneScript: (actIndex: number, sceneIndex: number) => Promise<void>;
  handleGenerateSceneImage: (actIndex: number, sceneIndex: number) => Promise<void>;
  handleGenerateSceneVideo: (actIndex: number, sceneIndex: number) => Promise<void>;
  handleSelectApiKey: () => Promise<void>;
  toggleTheme: () => void;
  resetProjectState: () => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

// Helper function to convert File to Base64
const fileToBase64 = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });

const AppProviderComponent: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stories, setStories] = useState<SavedStory[]>([]);
  const [projectConfig, setProjectConfig] = useState<ProjectConfig | null>(null);
  const [characters, setCharacters] = useState<Character[]>([]);
  const [userPrompt, setUserPrompt] = useState<string>('');
  const [enhancedPrompt, setEnhancedPrompt] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [loadingMessage, setLoadingMessage] = useState<string>('');
  const [storyModel, setStoryModel] = useState<Episode | null>(null);
  const [finalPlan, setFinalPlan] = useState<EpisodePlan | null>(null);
  const [iterationLogs, setIterationLogs] = useState<IterationLog[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<Theme>(() => {
    const saved = localStorage.getItem('theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  });
  const [establishingShot, setEstablishingShot] = useState<VisualAsset | null>(null);
  const [stylePalette, setStylePalette] = useState<VisualAsset | null>(null);
  const [keyObject, setKeyObject] = useState<KeyObject | null>(null);
  const [isAwaitingVPApproval, setIsAwaitingVPApproval] = useState<boolean>(false);
  const [seed] = useState(() => Math.floor(Math.random() * 1000000));
  const [apiKeySelected, setApiKeySelected] = useState<boolean | null>(null);

  // Theme management
  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    localStorage.setItem('theme', theme);
  }, [theme]);

  // Effect for API key check
  useEffect(() => {
    const checkApiKey = async () => {
      // @ts-ignore
      if (window.aistudio && await window.aistudio.hasSelectedApiKey()) {
        setApiKeySelected(true);
      } else {
        setApiKeySelected(false);
      }
    };
    checkApiKey();
  }, []);

  // Effect to load stories from DB on mount
  useEffect(() => {
    setStories(databaseService.loadStories());
  }, []);

  const resetProjectState = () => {
    setProjectConfig(null);
    setCharacters([]);
    setUserPrompt('');
    setEnhancedPrompt('');
    setIsLoading(false);
    setLoadingMessage('');
    setStoryModel(null);
    setFinalPlan(null);
    setIterationLogs([]);
    setError(null);
    setEstablishingShot(null);
    setStylePalette(null);
    setKeyObject(null);
    setIsAwaitingVPApproval(false);
  };

  const handleStartNewProject = () => {
    resetProjectState();
    setProjectConfig(INITIAL_PROJECT_CONFIG);
  };

  const handleProjectSubmit = async (config: ProjectConfig, productImageFile: File | null) => {
    let finalConfig = { ...config };
    if (productImageFile) {
      try {
        const base64DataUrl = await fileToBase64(productImageFile);
        finalConfig.productImageB64 = base64DataUrl.split(',')[1];
        finalConfig.productImageMimeType = productImageFile.type;
      } catch (e) {
        console.error("Failed to process product image file:", e);
        setError("Could not process the uploaded product image. Please try again.");
        return;
      }
    }
    setProjectConfig(finalConfig);
  };

  const handlePromptSubmit = async (prompt: string) => {
    setUserPrompt(prompt);
    runInitialGeneration(projectConfig!, prompt);
  };

  const handleSaveStory = () => {
    if (!projectConfig || !storyModel) {
      console.error('Cannot save: Missing required data');
      alert('Cannot save story. Please ensure you have completed the story generation.');
      return false;
    }

    try {
      const savedStory = databaseService.saveStory({
        projectConfig,
        storyModel,
        characters,
        establishingShot,
        stylePalette,
        keyObject,
      });
      setStories(databaseService.loadStories());
      console.log('Story saved successfully:', savedStory.id);
      return true;
    } catch (error) {
      console.error('Failed to save story:', error);
      alert('Failed to save story. Please try again.');
      return false;
    }
  };

  const handleDeleteStory = (storyId: string) => {
    if (window.confirm("Are you sure you want to delete this story? This action cannot be undone.")) {
      databaseService.deleteStory(storyId);
      setStories(databaseService.loadStories());
    }
  };

  const handleLoadStory = (storyId: string) => {
    const storyToLoad = stories.find(s => s.id === storyId);
    if (storyToLoad) {
      setProjectConfig(storyToLoad.projectConfig);
      setStoryModel(storyToLoad.storyModel);
      setCharacters(storyToLoad.characters);
      setEstablishingShot(storyToLoad.establishingShot);
      setStylePalette(storyToLoad.stylePalette);
      setKeyObject(storyToLoad.keyObject);
      
      // Reset other states
      setIterationLogs([]);
      setError(null);
      setIsAwaitingVPApproval(false);
      setFinalPlan(null);
      setEnhancedPrompt('');
      setUserPrompt('');
    }
  };

  const handleCharacterUpdate = (updatedCharacter: Character) => {
    setCharacters(prev => prev.map(c => c.name === updatedCharacter.name ? updatedCharacter : c));
  };

  const handleEnhancedPromptUpdate = (newPrompt: string) => {
    setEnhancedPrompt(newPrompt);
  };

  const addLog = (title: string, content: string | object) => {
    const contentAsString = typeof content === 'string' ? content : JSON.stringify(content, null, 2);
    setIterationLogs(prev => [...prev, { id: Date.now(), title, content: contentAsString }]);
  };

  const handleRegenerateCharacterDetails = async (characterName: string) => {
    const characterToRegen = characters.find(c => c.name === characterName);
    if (!characterToRegen || !projectConfig) return;

    setCharacters(prev => prev.map(c =>
      c.name === characterName ? { ...c, isRegeneratingDetails: true } : c
    ));

    try {
      const newDetails = await geminiService.regenerateCharacterDetails(
        {
          name: characterToRegen.name,
          species: characterToRegen.species,
          age: characterToRegen.age,
          coreConcept: characterToRegen.coreConcept
        },
        projectConfig.style,
        seed
      );

      const updatedChar = {
        ...characterToRegen,
        ...newDetails,
      }

      if (updatedChar.characterSheetB64) {
        const assets = await geminiService.generateCharacterSheetAssets(updatedChar, projectConfig.style);
        const sheet = await generateSheet(updatedChar, assets);
        setCharacters(prev => prev.map(c =>
          c.name === characterName
            ? { ...updatedChar, characterSheetB64: sheet, isRegeneratingDetails: false }
            : c
        ));
      } else {
        setCharacters(prev => prev.map(c =>
          c.name === characterName ? { ...updatedChar, isRegeneratingDetails: false } : c
        ));
      }

    } catch (e) {
      console.error(`Failed to regenerate details for ${characterName}:`, e);
      setError(`Could not regenerate details for ${characterName}. Please try again.`);
      setCharacters(prev => prev.map(c =>
        c.name === characterName ? { ...c, isRegeneratingDetails: false } : c
      ));
    }
  };

  const handleReplaceFace = async (characterName: string, file: File) => {
    const characterToUpdate = characters.find(c => c.name === characterName);
    if (!characterToUpdate || !characterToUpdate.characterSheetB64 || !projectConfig) {
      setError("Cannot replace face: Character or original image not found.");
      return;
    }

    setCharacters(prev => prev.map(c =>
      c.name === characterName ? { ...c, isReplacingFace: true } : c
    ));
    setError(null);

    try {
      const optimizedFaceImage = await geminiService.preprocessFaceImage(file);
      const newSheetBase64Url = await geminiService.replaceCharacterFace(
        characterToUpdate,
        optimizedFaceImage,
        projectConfig.style
      );

      const syncedDetails = await geminiService.describeCharacterFromImage(
        newSheetBase64Url,
        {
          name: characterToUpdate.name,
          species: characterToUpdate.species,
          age: characterToUpdate.age,
          coreConcept: characterToUpdate.coreConcept
        },
        projectConfig.style,
        seed
      );

      setCharacters(prev => prev.map(c =>
        c.name === characterName ? {
          ...characterToUpdate,
          ...syncedDetails,
          characterSheetB64: newSheetBase64Url,
          isReplacingFace: false
        } : c
      ));

    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`Failed to blend face naturally for ${characterName}. The system analyzes the original character's lighting, colors, and style to ensure seamless integration. Try with a clearer face image or different lighting conditions.`);
      setCharacters(prev => prev.map(c =>
        c.name === characterName ? { ...c, isReplacingFace: false } : c
      ));
    }
  };

  const handleSyncCharacterDetails = async (characterName: string) => {
    const characterToSync = characters.find(c => c.name === characterName);
    if (!characterToSync || !characterToSync.characterSheetB64 || !projectConfig) return;

    setCharacters(prev => prev.map(c =>
      c.name === characterName ? { ...c, isSyncingDetails: true } : c
    ));

    try {
      const syncedDetails = await geminiService.describeCharacterFromImage(
        characterToSync.characterSheetB64,
        {
          name: characterToSync.name,
          species: characterToSync.species,
          age: characterToSync.age,
          coreConcept: characterToSync.coreConcept
        },
        projectConfig.style,
        seed
      );

      setCharacters(prev => prev.map(c =>
        c.name === characterName
          ? {
            ...characterToSync,
            ...syncedDetails,
            isSyncingDetails: false
          }
          : c
      ));

    } catch (e) {
      console.error(`Failed to sync details for ${characterName}:`, e);
      setError(`Could not sync details for ${characterName}. Please try again.`);
      setCharacters(prev => prev.map(c =>
        c.name === characterName ? { ...c, isSyncingDetails: false } : c
      ));
    }
  };

  const handleGenerateCharacterSheet = async (characterName: string) => {
    const characterToGen = characters.find(c => c.name === characterName);
    if (!characterToGen || !projectConfig) return;

    setCharacters(prev => prev.map(c =>
      c.name === characterName ? { ...c, isGeneratingSheet: true } : c
    ));

    try {
      const assets = await geminiService.generateCharacterSheetAssets(characterToGen, projectConfig.style);
      const sheet = await generateSheet(characterToGen, assets);

      const syncedDetails = await geminiService.describeCharacterFromImage(
        sheet,
        {
          name: characterToGen.name,
          species: characterToGen.species,
          age: characterToGen.age,
          coreConcept: characterToGen.coreConcept
        },
        projectConfig.style,
        seed
      );

      setCharacters(prev => prev.map(c =>
        c.name === characterName
          ? {
            ...characterToGen,
            ...syncedDetails,
            characterSheetB64: sheet,
            isGeneratingSheet: false
          }
          : c
      ));
    } catch (e) {
      console.error(`Could not generate sheet for ${characterName}:`, e);
      setError(`Could not generate sheet for ${characterName}.`);
      setCharacters(prev => prev.map(c =>
        c.name === characterName ? { ...c, isGeneratingSheet: false } : c
      ));
    }
  };

  const runInitialGeneration = useCallback(async (config: ProjectConfig, prompt: string) => {
    setIsLoading(true);
    setError(null);
    setIterationLogs([]);
    setCharacters([]);
    setEstablishingShot(null);
    setStylePalette(null);
    setKeyObject(null);

    try {
      setLoadingMessage('Enhancing your prompt...');
      const enhancedPromptResult = await geminiService.enhancePrompt(config, prompt, seed);
      setEnhancedPrompt(enhancedPromptResult);
      addLog('✨ Enhanced Prompt', enhancedPromptResult);

      setLoadingMessage('Generating character details...');
      let generatedCharacters = await geminiService.generateCharacters(config, enhancedPromptResult, seed);
      setCharacters(generatedCharacters);

      setIsAwaitingVPApproval(true);

    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`An error occurred during initial generation: ${errorMessage}. Please try again.`);
    } finally {
      setIsLoading(false);
    }
  }, [seed]);

  const runFinalization = useCallback(async () => {
    setIsLoading(true);
    setIsAwaitingVPApproval(false);
    setError(null);

    if (!projectConfig || !enhancedPrompt || !characters.length || !establishingShot || !stylePalette || !keyObject) {
      // Allow finalizing without visual assets
    }

    try {
      let currentPlan: EpisodePlan;
      setLoadingMessage('Iteration 1: Reasoning about Episode Structure...');
      currentPlan = await geminiService.reasonStep(projectConfig, enhancedPrompt, characters, seed);
      addLog('🤔 Iteration 1: Initial Episode Plan', currentPlan);

      for (let i = 1; i <= 2; i++) {
        setLoadingMessage(`Iteration ${i + 1}: Reflecting on weaknesses...`);
        const critique = await geminiService.reflectStep(currentPlan, characters, seed);
        addLog(`🔍 Iteration ${i + 1}: Self-Critique`, critique);

        setLoadingMessage(`Iteration ${i + 1}: Refining the episode plan...`);
        currentPlan = await geminiService.refineStep(currentPlan, critique, characters, seed);
        addLog(`🔧 Iteration ${i + 1}: Refined Episode Plan`, currentPlan);
      }
      setFinalPlan(currentPlan);

      setLoadingMessage('Finalizing with a production polish...');
      const finalModel = await geminiService.finalPolishStep(projectConfig, currentPlan, characters, {
        establishingShot: establishingShot || { description: 'Not generated.' },
        stylePalette: stylePalette || { description: 'Not generated.' },
        keyObject: keyObject || { name: 'Key Object', description: 'Not generated.' },
      }, seed);
      addLog('🎬 Final Polish', "The complete Episode Script is ready!");

      setStoryModel(finalModel);

    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
      setError(`An error occurred while finalizing the story: ${errorMessage}. Please try again.`);
    } finally {
      setIsLoading(false);
    }
  }, [projectConfig, enhancedPrompt, characters, establishingShot, stylePalette, keyObject, seed]);

  const handleRegenerateAsset = async (
    assetName: 'establishingShot' | 'stylePalette' | 'keyObject',
    generatorFn: () => Promise<VisualAsset | KeyObject>
  ) => {
    const setState = (updater: React.Dispatch<React.SetStateAction<any>>) => {
      updater((prev: any) => ({ ...(prev || { description: '' }), isRegenerating: true }));
    };

    if (assetName === 'establishingShot') setState(setEstablishingShot);
    else if (assetName === 'stylePalette') setState(setStylePalette);
    else if (assetName === 'keyObject') setState(setKeyObject);

    try {
      const newAsset = await generatorFn();
      if (assetName === 'establishingShot') setEstablishingShot({ ...newAsset, isRegenerating: false } as VisualAsset);
      else if (assetName === 'stylePalette') setStylePalette({ ...newAsset, isRegenerating: false } as VisualAsset);
      else if (assetName === 'keyObject') setKeyObject({ ...newAsset, isRegenerating: false } as KeyObject);
    } catch (e) {
      console.error(`Failed to regenerate ${assetName}`, e);
      setError(`Failed to regenerate ${assetName}. Please try again.`);
      if (assetName === 'establishingShot') setEstablishingShot(null);
      else if (assetName === 'stylePalette') setStylePalette(null);
      else if (assetName === 'keyObject') setKeyObject(null);
    }
  };

  const updateSceneState = (actIndex: number, sceneIndex: number, updates: object) => {
    setStoryModel(prevModel => {
      if (!prevModel) return null;
      const newModel = JSON.parse(JSON.stringify(prevModel));
      Object.assign(newModel.acts[actIndex].scenes[sceneIndex], updates);
      return newModel;
    });
  };

  const handleUpdateSceneScript = (actIndex: number, sceneIndex: number, newScript: string) => {
    updateSceneState(actIndex, sceneIndex, { script: newScript });
  };

  const handleRegenerateSceneScript = async (actIndex: number, sceneIndex: number) => {
    if (!projectConfig || !finalPlan || !characters.length || !establishingShot || !stylePalette || !keyObject) return;

    updateSceneState(actIndex, sceneIndex, { isRegeneratingScript: true });

    try {
      const scenePlan = finalPlan.acts[actIndex].scenes[sceneIndex];
      const totalScenes = finalPlan.acts.flatMap(a => a.scenes).length;
      let sceneCounter = 0;
      let isLastScene = false;
      for (let i = 0; i <= actIndex; i++) {
        for (let j = 0; j < (i === actIndex ? sceneIndex + 1 : finalPlan.acts[i].scenes.length); j++) {
          sceneCounter++;
        }
      }
      if (sceneCounter === totalScenes) {
        isLastScene = true;
      }

      const newScene = await geminiService.regenerateSingleScene(
        projectConfig,
        scenePlan,
        isLastScene,
        characters, {
          establishingShot,
          stylePalette,
          keyObject,
        },
        Math.floor(Math.random() * 1000000)
      );
      updateSceneState(actIndex, sceneIndex, { ...newScene, isRegeneratingScript: false });
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Failed to regenerate scene.");
      updateSceneState(actIndex, sceneIndex, { isRegeneratingScript: false });
    }
  };

  const handleGenerateSceneImage = async (actIndex: number, sceneIndex: number) => {
    if (!storyModel || !projectConfig) return;

    const scene = storyModel.acts[actIndex].scenes[sceneIndex];
    updateSceneState(actIndex, sceneIndex, { isVisualizing: true });

    try {
      const imageB64 = await geminiService.generateSceneImage(scene.script, projectConfig.style);
      updateSceneState(actIndex, sceneIndex, { storyboardImageB64: imageB64, isVisualizing: false });
    } catch (e) {
      console.error(e);
      setError(e instanceof Error ? e.message : "Failed to visualize scene.");
      updateSceneState(actIndex, sceneIndex, { isVisualizing: false });
    }
  };

  const handleSelectApiKey = async () => {
    // @ts-ignore
    if (window.aistudio) {
      // @ts-ignore
      await window.aistudio.openSelectKey();
      setApiKeySelected(true);
    }
  };

  const handleGenerateSceneVideo = async (actIndex: number, sceneIndex: number) => {
    if (!storyModel || !projectConfig) return;

    const scene = storyModel.acts[actIndex].scenes[sceneIndex];
    updateSceneState(actIndex, sceneIndex, {
      isGeneratingVideo: true,
      videoGenerationProgress: 'Preparing...',
      videoGenerationError: undefined,
      videoUri: undefined
    });

    try {
      const downloadLink = await geminiService.generateSceneVideo(
        scene.script,
        (progressMessage: string) => {
          updateSceneState(actIndex, sceneIndex, { videoGenerationProgress: progressMessage });
        }
      );

      updateSceneState(actIndex, sceneIndex, { videoGenerationProgress: 'Downloading video file...' });

      const response = await fetch(`${downloadLink}&key=${process.env.API_KEY}`);
      if (!response.ok) {
        throw new Error(`Failed to download video: ${response.statusText}`);
      }
      const videoBlob = await response.blob();
      const videoUrl = URL.createObjectURL(videoBlob);

      updateSceneState(actIndex, sceneIndex, { isGeneratingVideo: false, videoUri: videoUrl, videoGenerationProgress: 'Done!' });
    } catch (e) {
      console.error(e);
      const errorMessage = e instanceof Error ? e.message : "An unknown error occurred.";

      if (errorMessage.includes("Requested entity was not found")) {
        setApiKeySelected(false);
        updateSceneState(actIndex, sceneIndex, {
          isGeneratingVideo: false,
          videoGenerationError: "API Key is invalid or not found. Please select a valid key and try again."
        });
      } else {
        updateSceneState(actIndex, sceneIndex, { isGeneratingVideo: false, videoGenerationError: errorMessage });
      }
    }
  };

  const toggleTheme = () => {
    setTheme(prevTheme => prevTheme === 'light' ? 'dark' : 'light');
  };

  const value: AppContextType = {
    stories,
    projectConfig,
    characters,
    userPrompt,
    enhancedPrompt,
    isLoading,
    loadingMessage,
    storyModel,
    finalPlan,
    iterationLogs,
    error,
    theme,
    establishingShot,
    stylePalette,
    keyObject,
    isAwaitingVPApproval,
    seed,
    apiKeySelected,
    handleStartNewProject,
    handleProjectSubmit,
    handlePromptSubmit,
    handleSaveStory,
    handleDeleteStory,
    handleLoadStory,
    handleCharacterUpdate,
    handleEnhancedPromptUpdate,
    setUserPrompt,
    handleRegenerateCharacterDetails,
    handleReplaceFace,
    handleSyncCharacterDetails,
    handleGenerateCharacterSheet,
    runFinalization,
    handleRegenerateAsset,
    updateSceneState,
    handleUpdateSceneScript,
    handleRegenerateSceneScript,
    handleGenerateSceneImage,
    handleGenerateSceneVideo,
    handleSelectApiKey,
    toggleTheme,
    resetProjectState,
  };

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};

export default AppProviderComponent;
