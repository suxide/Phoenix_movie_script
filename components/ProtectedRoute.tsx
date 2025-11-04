import React from 'react';
import { Navigate } from 'react-router-dom';
import { useApp } from '../providers/AppProvider';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiresProject?: boolean;
  requiresPrompt?: boolean;
  requiresCharacters?: boolean;
  requiresStory?: boolean;
}

/**
 * ProtectedRoute component ensures users follow the proper workflow:
 * Gallery → Project Setup → Prompt Input → Refinement → Story Output
 */
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requiresProject = false,
  requiresPrompt = false,
  requiresCharacters = false,
  requiresStory = false,
}) => {
  const { projectConfig, userPrompt, characters, storyModel } = useApp();

  // Check if story is required but not available
  if (requiresStory && !storyModel) {
    return <Navigate to="/refinement" replace />;
  }

  // Check if characters are required but not available
  if (requiresCharacters && characters.length === 0) {
    return <Navigate to="/prompt" replace />;
  }

  // Check if prompt is required but not available
  if (requiresPrompt && !userPrompt) {
    return <Navigate to="/project" replace />;
  }

  // Check if project is required but not available
  if (requiresProject && !projectConfig) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
