// components/StoryOutput.tsx

import React, { useState, useMemo } from 'react';
// FIX: Import `ProjectConfig` to use as a strong type.
import type { Episode, Scene, Character, VisualAsset, KeyObject, ProjectConfig } from '../types';
import Button from './ui/Button';
import Card from './ui/Card';
import Loader from './ui/Loader';
import { exportEpisodeForVEO3, exportEpisodeAsJSON, downloadTextFile, downloadJSONFile, enrichCharacterWithHexCodes } from '../services/sceneUtils';

const ApiKeyPrompt: React.FC<{ onSelectApiKey: () => void }> = ({ onSelectApiKey }) => (
  <Card className="bg-yellow-50 dark:bg-yellow-900/30 border-yellow-400 dark:border-yellow-600">
    <div className="flex flex-col md:flex-row items-center justify-center text-center md:text-left gap-4">
      <div className="text-yellow-500 text-3xl">⚠️</div>
      <div className="flex-grow">
        <h4 className="font-bold text-yellow-800 dark:text-yellow-200">API Key Required for Video Generation</h4>
        <p className="text-sm text-yellow-700 dark:text-yellow-300">
          The Veo video generation model requires you to select your own API key. This is a mandatory step.
          Please ensure your project has billing enabled. For more information, see the{' '}
          <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" rel="noopener noreferrer" className="underline hover:text-yellow-500">
            billing documentation
          </a>.
        </p>
      </div>
      <Button onClick={onSelectApiKey} variant="primary" className="mt-2 md:mt-0 flex-shrink-0">
        Select API Key
      </Button>
    </div>
  </Card>
);

interface StoryOutputProps {
  storyModel: Episode;
  // FIX: Corrected the type for `projectConfig` from `any` to `ProjectConfig`.
  projectConfig: ProjectConfig; 
  characters: Character[];
  onReset: () => void;
  onSave: () => boolean;
  establishingShot: VisualAsset | null;
  stylePalette: VisualAsset | null;
  keyObject: KeyObject | null;
  onUpdateSceneScript: (actIndex: number, sceneIndex: number, newScript: string) => void;
  onRegenerateSceneScript: (actIndex: number, sceneIndex: number) => void;
  onGenerateSceneImage: (actIndex: number, sceneIndex: number) => void;
  onGenerateSceneVideo: (actIndex: number, sceneIndex: number) => void;
  apiKeySelected: boolean | null;
  onSelectApiKey: () => void;
}

interface SceneScriptProps {
  scene: Scene;
  sceneNumber: number;
  characters: Character[];
  actIndex: number;
  sceneIndex: number;
  onUpdateSceneScript: (actIndex: number, sceneIndex: number, newScript: string) => void;
  onRegenerateSceneScript: (actIndex: number, sceneIndex: number) => void;
  onGenerateSceneImage: (actIndex: number, sceneIndex: number) => void;
  onGenerateSceneVideo: (actIndex: number, sceneIndex: number) => void;
  apiKeySelected: boolean | null;
}

const SceneScript: React.FC<SceneScriptProps> = ({ 
  scene, 
  sceneNumber, 
  characters,
  actIndex,
  sceneIndex,
  onUpdateSceneScript,
  onRegenerateSceneScript,
  onGenerateSceneImage,
  onGenerateSceneVideo,
  apiKeySelected,
}) => {
  const [copied, setCopied] = useState(false);
  const [scriptContent, setScriptContent] = useState(scene.script);

  const handleCopy = () => {
    navigator.clipboard.writeText(scriptContent);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  
  const handleScriptChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setScriptContent(e.target.value);
  };
  
  const handleScriptBlur = () => {
    if (scene.script !== scriptContent) {
      onUpdateSceneScript(actIndex, sceneIndex, scriptContent);
    }
  };

  const charactersInScene = useMemo(() => {
    return characters.filter(char => scene.script.includes(`- Name: ${char.name}`));
  }, [scene.script, characters]);
  
  const isLoading = scene.isVisualizing || scene.isRegeneratingScript || scene.isGeneratingVideo;

  // Determine if this is an extend or new scene
  const isFirstScene = sceneNumber === 1;
  const sceneType = scene.previousSceneEnding ? 'extend' : 'new';
  const hasEndingState = !!(scene.endingState && scene.endingState.visualState);

  return (
    <div className="bg-white dark:bg-gray-800 p-4 rounded-lg border border-gray-200 dark:border-gray-700 relative">
      <div className="flex justify-between items-start mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h4 className="font-bold text-lg text-indigo-600 dark:text-indigo-400">SCENE {sceneNumber}: {scene.title}</h4>
            {!isFirstScene && (
              <span className={`px-2 py-1 text-xs font-semibold rounded-md ${
                sceneType === 'extend' 
                  ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border border-green-300 dark:border-green-700' 
                  : 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border border-blue-300 dark:border-blue-700'
              }`}>
                VEO3: {sceneType.toUpperCase()}
              </span>
            )}
            {isFirstScene && (
              <span className="px-2 py-1 text-xs font-semibold rounded-md bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border border-purple-300 dark:border-purple-700">
                OPENING SCENE
              </span>
            )}
            {hasEndingState && (
              <span className="px-2 py-1 text-xs font-semibold rounded-md bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
                ✓ EXTEND READY
              </span>
            )}
          </div>
          {charactersInScene.length > 0 && (
            <div className="flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
              <span className="font-medium">Characters:</span>
              <div className="flex flex-wrap gap-2">
                {charactersInScene.map(char => (
                  <span key={char.name} className="px-2 py-0.5 bg-gray-100 dark:bg-gray-700 rounded text-xs border border-gray-300 dark:border-gray-600">
                    {char.name}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 ml-4">
            <Button onClick={() => onRegenerateSceneScript(actIndex, sceneIndex)} size="small" variant="secondary" disabled={isLoading}>
                Regenerate Script
            </Button>
            <Button onClick={handleCopy} size="small" variant="secondary">
              {copied ? 'Copied!' : 'Copy Prompt'}
            </Button>
        </div>
      </div>
      
      {isLoading && (
        <div className="absolute inset-0 bg-white/80 dark:bg-gray-900/80 z-10 flex items-center justify-center rounded-lg">
            <Loader message={
              scene.isGeneratingVideo ? (scene.videoGenerationProgress || 'Generating video...') :
              scene.isRegeneratingScript ? "Regenerating Script..." : 
              "Visualizing Scene..."
            } />
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2">
            <textarea
                value={scriptContent}
                onChange={handleScriptChange}
                onBlur={handleScriptBlur}
                className="w-full h-full bg-gray-50 dark:bg-gray-900/50 border border-gray-300 dark:border-gray-700 rounded-md shadow-sm px-3 py-2 text-gray-700 dark:text-gray-300 whitespace-pre-wrap font-mono text-xs sm:text-sm leading-relaxed focus:outline-none focus:ring-2 focus:ring-indigo-500"
                rows={20}
            />
        </div>
        
        <div className="space-y-4">
            <div>
              <h5 className="font-semibold text-gray-600 dark:text-gray-300 mb-2 text-sm">Video & Storyboard:</h5>
                <div className="relative aspect-video bg-gray-200 dark:bg-gray-700 rounded-md flex items-center justify-center overflow-hidden">
                    {scene.videoUri ? (
                        <video 
                            key={scene.videoUri} // force re-render on URI change
                            src={scene.videoUri} 
                            controls 
                            autoPlay 
                            loop 
                            muted
                            className="w-full h-full object-cover"
                        />
                    ) : scene.storyboardImageB64 ? (
                        <>
                            <img 
                                src={`data:image/png;base64,${scene.storyboardImageB64}`} 
                                alt={`Storyboard for Scene ${sceneNumber}`}
                                className="w-full h-full object-cover rounded-md"
                            />
                            {/* Download Button */}
                            <a
                                href={`data:image/png;base64,${scene.storyboardImageB64}`}
                                download={`scene_${sceneNumber}_${scene.title.replace(/\s+/g, '_')}_storyboard.png`}
                                className="absolute top-2 right-2 bg-white/90 dark:bg-gray-800/90 hover:bg-white dark:hover:bg-gray-800 text-gray-700 dark:text-gray-300 p-2 rounded-lg shadow-md transition-all duration-200 hover:scale-110"
                                title="Download storyboard"
                            >
                                <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                                </svg>
                            </a>
                        </>
                    ) : (
                        <p className="text-xs text-gray-500 dark:text-gray-400 p-2 text-center">Generate a video or visualize the scene as a storyboard image.</p>
                    )}
                </div>
                {scene.videoGenerationError && (
                  <p className="text-xs text-red-600 dark:text-red-400 mt-2">{scene.videoGenerationError}</p>
                )}
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <Button 
                      onClick={() => onGenerateSceneVideo(actIndex, sceneIndex)} 
                      variant="primary" 
                      size="small"
                      className="w-full"
                      disabled={isLoading || !apiKeySelected}
                      title={!apiKeySelected ? "Please select an API key first" : "Generate 8s video clip"}
                  >
                      Generate Video
                  </Button>
                  <Button 
                      onClick={() => onGenerateSceneImage(actIndex, sceneIndex)} 
                      variant="secondary" 
                      size="small"
                      className="w-full"
                      disabled={isLoading}
                  >
                      Visualize Image
                  </Button>
                </div>
            </div>
            {charactersInScene.length > 0 && (
              <div>
                <h5 className="font-semibold text-gray-600 dark:text-gray-300 mb-2 text-sm">Character References:</h5>
                <div className="space-y-3">
                  {charactersInScene.map(char => (
                    <div key={char.name} className="text-center">
                      {char.characterSheetB64 && (
                        <img 
                          src={char.characterSheetB64} 
                          alt={`Reference for ${char.name}`}
                          className="rounded-md w-full object-contain"
                        />
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
        </div>
      </div>

      {scene.continuityNote && (
        <div className="mt-4 pt-3 border-t border-gray-200 dark:border-gray-700 flex items-center gap-2 text-sm text-gray-600 dark:text-gray-400">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5 flex-shrink-0 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
            </svg>
            <span className="italic">{scene.continuityNote}</span>
        </div>
      )}
    </div>
  );
};

interface VisualAssetDisplayProps {
  asset: VisualAsset | KeyObject | null;
  downloadFilename: string;
  // FIX: Add missing 'title' prop to fix TypeScript errors.
  title: string;
}

const VisualAssetDisplay: React.FC<VisualAssetDisplayProps> = ({ asset, title, downloadFilename }) => {
  if (!asset) return null;

  const assetName = (asset && 'name' in asset) ? (asset as KeyObject).name : null;

  return (
    <div className="bg-gray-100 dark:bg-gray-900/50 p-4 rounded-lg flex flex-col sm:flex-row items-center gap-4 border border-gray-200 dark:border-gray-700">
      {asset.imageB64 && (
        <img
          src={`data:image/png;base64,${asset.imageB64}`}
          alt={title}
          className="w-48 h-28 object-cover rounded-md flex-shrink-0"
        />
      )}
      <div className="flex-grow text-center sm:text-left">
        <h5 className="font-bold text-gray-800 dark:text-gray-200">{title}{assetName && `: ${assetName}`}</h5>
        <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">{asset.description}</p>
      </div>
      {asset.imageB64 && (
        <a
          href={`data:image/png;base64,${asset.imageB64}`}
          download={downloadFilename}
          className="w-full sm:w-auto text-center bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-2 px-4 rounded-md transition-colors mt-2 sm:mt-0"
        >
          Download Asset
        </a>
      )}
    </div>
  );
};


const StoryOutput: React.FC<StoryOutputProps> = ({ 
    storyModel, 
    projectConfig, 
    characters, 
    onReset, 
    onSave,
    establishingShot,
    stylePalette,
    keyObject,
    onUpdateSceneScript,
    onRegenerateSceneScript,
    onGenerateSceneImage,
    onGenerateSceneVideo,
    apiKeySelected,
    onSelectApiKey,
}) => {
  const [saved, setSaved] = useState(false);
  const [allCopied, setAllCopied] = useState(false);
  const [exported, setExported] = useState(false);
  const [exportedJSON, setExportedJSON] = useState(false);
  let sceneCounter = 1;

  const handleSave = () => {
    const success = onSave();
    if (success) {
      setSaved(true);
      setTimeout(() => setSaved(false), 3000);
    }
  };

  const handleCopyAll = () => {
    const allScripts = storyModel.acts.flatMap(act => act.scenes).map((scene, index) => {
        return `--- SCENE ${index + 1}: ${scene.title} ---\n\n${scene.script}`;
    }).join('\n\n\n');
    navigator.clipboard.writeText(allScripts);
    setAllCopied(true);
    setTimeout(() => setAllCopied(false), 2000);
  };

  const handleExportForVEO3 = () => {
    const exportContent = exportEpisodeForVEO3(storyModel);
    const filename = `${storyModel.title.replace(/\s+/g, '_')}_VEO3_Export.txt`;
    downloadTextFile(exportContent, filename);
    setExported(true);
    setTimeout(() => setExported(false), 2000);
  };

  const handleExportJSON = () => {
    const jsonData = exportEpisodeAsJSON(storyModel, characters);
    const filename = `${storyModel.title.replace(/\s+/g, '_')}_VEO3_Data.json`;
    downloadJSONFile(jsonData, filename);
    setExportedJSON(true);
    setTimeout(() => setExportedJSON(false), 2000);
  };

  return (
    <Card className="w-full max-w-7xl mx-auto">
      <div className="space-y-8">
        <header className="text-center">
            {/* FIX: Removed conditional rendering for series title as 'series' videoType is no longer supported. */}
            <h1 className="text-4xl font-bold text-gray-900 dark:text-white">{storyModel.title}</h1>
            <p className="text-lg text-gray-600 dark:text-gray-300 mt-2">Your interactive storyboard is ready. Refine your vision.</p>
        </header>
        
        {apiKeySelected === false && (
            <ApiKeyPrompt onSelectApiKey={onSelectApiKey} />
        )}

        {/* Production Assets - Hidden per user request
        <div className="space-y-6">
            <h3 className="text-2xl font-bold text-indigo-600 dark:text-indigo-300 text-center">🎨 Production Assets</h3>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <VisualAssetDisplay asset={establishingShot} title="Establishing Shot" downloadFilename="establishing_shot.png" />
              <VisualAssetDisplay asset={stylePalette} title="Style & Color Palette" downloadFilename="style_palette.png" />
              <VisualAssetDisplay asset={keyObject} title="Key Object" downloadFilename={`${keyObject?.name?.replace(/\s+/g, '_') || 'key_object'}.png`} />
            </div>
        </div>
        */}

        <div className="bg-indigo-100 dark:bg-indigo-900/30 border border-indigo-200 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200 p-4 rounded-lg text-center">
          <p>💡 <strong className="font-semibold">Director's Chair:</strong> Use "Generate Video" to create an 8-second clip for your scene. You can also "Visualize Image" for a static storyboard, or directly edit any script for full control.</p>
        </div>

        <div className="space-y-8">
          {storyModel.acts.map((act, actIndex) => (
            <div key={actIndex} className="p-4 border-l-4 border-indigo-500 bg-gray-50 dark:bg-gray-800/50 rounded-r-lg">
              <h3 className="text-3xl font-bold text-indigo-600 dark:text-indigo-300 mb-4">Act {actIndex + 1}: {act.title}</h3>
              <div className="space-y-4">
                {act.scenes.map((scene, sceneIndex) => {
                   return (
                     <SceneScript 
                      key={`${actIndex}-${sceneIndex}`}
                      scene={scene} 
                      sceneNumber={sceneCounter++} 
                      characters={characters}
                      actIndex={actIndex}
                      sceneIndex={sceneIndex}
                      onUpdateSceneScript={onUpdateSceneScript}
                      onRegenerateSceneScript={onRegenerateSceneScript}
                      onGenerateSceneImage={onGenerateSceneImage}
                      onGenerateSceneVideo={onGenerateSceneVideo}
                      apiKeySelected={apiKeySelected}
                    />
                   );
                })}
              </div>
            </div>
          ))}
        </div>
        
        <div className="flex flex-wrap justify-center items-center gap-3 pt-6 border-t border-gray-200 dark:border-gray-700">
          <Button onClick={onReset} variant="secondary">Back to Library</Button>
          <Button onClick={handleCopyAll} variant="secondary" disabled={allCopied}>
            {allCopied ? 'All Prompts Copied!' : 'Copy All Prompts'}
          </Button>
          <Button onClick={handleExportForVEO3} variant="secondary" disabled={exported}>
            <span className="flex items-center space-x-2">
              {exported ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Exported TXT!</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                  <span>Export TXT</span>
                </>
              )}
            </span>
          </Button>
          <Button onClick={handleExportJSON} variant="outline" disabled={exportedJSON}>
            <span className="flex items-center space-x-2">
              {exportedJSON ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Exported JSON!</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" />
                  </svg>
                  <span>Export JSON</span>
                </>
              )}
            </span>
          </Button>
          <Button onClick={handleSave} disabled={saved}>
            <span className="flex items-center space-x-2">
              {saved ? (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>Saved to Library!</span>
                </>
              ) : (
                <>
                  <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
                  </svg>
                  <span>Save Story</span>
                </>
              )}
            </span>
          </Button>
        </div>
      </div>
    </Card>
  );
};

export default StoryOutput;
