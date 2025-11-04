import React, { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../providers/AppProvider';
import RefinementView from '../components/RefinementView';
import * as geminiService from '../services/geminiService';

const Refinement: React.FC = () => {
  const navigate = useNavigate();
  const {
    error,
    iterationLogs,
    characters,
    isLoading,
    loadingMessage,
    handleReplaceFace,
    handleCharacterUpdate,
    handleRegenerateCharacterDetails,
    handleGenerateCharacterSheet,
    handleSyncCharacterDetails,
    enhancedPrompt,
    handleEnhancedPromptUpdate,
    establishingShot,
    stylePalette,
    keyObject,
    isAwaitingVPApproval,
    runFinalization,
    handleRegenerateAsset,
    projectConfig,
    seed,
    storyModel
  } = useApp();

  const handleBack = () => {
    navigate('/prompt');
  };

  const handleReset = () => {
    navigate('/');
  };

  const handleFinalize = async () => {
    await runFinalization();
    if (storyModel) {
      navigate('/story');
    }
  };

  useEffect(() => {
    if (storyModel) {
      navigate('/story');
    }
  }, [storyModel, navigate]);

  if (error) {
    return (
      <div className="text-center p-8 bg-red-100 dark:bg-red-900/50 border border-red-300 dark:border-red-500 rounded-lg">
        <p className="text-xl text-red-700 dark:text-red-300">{error}</p>
        <button onClick={handleReset} className="mt-4 px-4 py-2 bg-red-600 rounded-md hover:bg-red-500 text-white">
          Back to Library
        </button>
      </div>
    );
  }

  return (
    <RefinementView
      logs={iterationLogs}
      characters={characters}
      isLoading={isLoading}
      loadingMessage={loadingMessage}
      onReplaceFace={handleReplaceFace}
      onUpdate={handleCharacterUpdate}
      onRegenerateDetails={handleRegenerateCharacterDetails}
      onGenerateSheet={handleGenerateCharacterSheet}
      onSyncDetails={handleSyncCharacterDetails}
      enhancedPrompt={enhancedPrompt}
      onEnhancedPromptUpdate={handleEnhancedPromptUpdate}
      establishingShot={establishingShot}
      stylePalette={stylePalette}
      keyObject={keyObject}
      isAwaitingVPApproval={isAwaitingVPApproval}
      onApproveVP={handleFinalize}
      onRegenerateEstablishingShot={() => handleRegenerateAsset('establishingShot', () => geminiService.generateEstablishingShot(projectConfig!, enhancedPrompt, seed))}
      onRegenerateStylePalette={() => handleRegenerateAsset('stylePalette', () => geminiService.generateStylePalette(projectConfig!, enhancedPrompt, seed))}
      onRegenerateKeyObject={() => handleRegenerateAsset('keyObject', () => geminiService.identifyAndGenerateKeyObject(projectConfig!, enhancedPrompt, seed))}
    />
  );
};

export default Refinement;
