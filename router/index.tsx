import React from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import Layout from './Layout';
import Gallery from '../routes/Gallery';
import ProjectCreation from '../routes/ProjectCreation';
import PromptInputRoute from '../routes/PromptInput';
import Refinement from '../routes/Refinement';
import StoryOutputRoute from '../routes/StoryOutput';
import ProtectedRoute from '../components/ProtectedRoute';

export const router = createBrowserRouter([
  {
    path: '/',
    element: <Layout />,
    children: [
      {
        index: true,
        element: <Gallery />,
      },
      {
        path: 'project',
        element: <ProjectCreation />,
      },
      {
        path: 'prompt',
        element: (
          <ProtectedRoute requiresProject>
            <PromptInputRoute />
          </ProtectedRoute>
        ),
      },
      {
        path: 'refinement',
        element: (
          <ProtectedRoute requiresProject requiresPrompt>
            <Refinement />
          </ProtectedRoute>
        ),
      },
      {
        path: 'story',
        element: (
          <ProtectedRoute requiresProject requiresPrompt requiresCharacters requiresStory>
            <StoryOutputRoute />
          </ProtectedRoute>
        ),
      },
    ],
  },
]);

const AppRouter: React.FC = () => {
  return <RouterProvider router={router} />;
};

export default AppRouter;
