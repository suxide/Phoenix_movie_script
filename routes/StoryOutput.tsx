import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../providers/AppProvider';
import StoryOutput from '../components/StoryOutput';

const StoryOutputRoute: React.FC = () => {
  const navigate = useNavigate();
  const {
    storyModel,
    projectConfig,
    characters,
    establishingShot,
    stylePalette,
    keyObject,
    handleUpdateSceneScript,
    handleRegenerateSceneScript,
    handleGenerateSceneImage,
    handleGenerateSceneVideo,
    apiKeySelected,
    handleSelectApiKey,
    handleSaveStory
  } = useApp();

  const handleReset = () => {
    navigate('/');
  };

  if (!storyModel || !projectConfig) {
    return <div>Loading...</div>;
  }

  return (
    <StoryOutput
      storyModel={storyModel}
      projectConfig={projectConfig}
      characters={characters}
      onReset={handleReset}
      onSave={handleSaveStory}
      establishingShot={establishingShot}
      stylePalette={stylePalette}
      keyObject={keyObject}
      onUpdateSceneScript={handleUpdateSceneScript}
      onRegenerateSceneScript={handleRegenerateSceneScript}
      onGenerateSceneImage={handleGenerateSceneImage}
      onGenerateSceneVideo={handleGenerateSceneVideo}
      apiKeySelected={apiKeySelected}
      onSelectApiKey={handleSelectApiKey}
    />
  );
};

export default StoryOutputRoute;
