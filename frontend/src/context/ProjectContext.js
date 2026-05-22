import React, { createContext, useContext, useState, useCallback, useMemo } from 'react';

const ProjectContext = createContext(null);

export function ProjectProvider({ children }) {
  const [currentProject, setCurrentProject] = useState(null);
  const [projectList, setProjectList] = useState([]);

  const selectProject = useCallback((project) => {
    setCurrentProject(project);
  }, []);

  const clearProject = useCallback(() => {
    setCurrentProject(null);
  }, []);

  const value = useMemo(() => ({
    currentProject,
    projectList,
    setProjectList,
    selectProject,
    clearProject,
  }), [currentProject, projectList, selectProject, clearProject]);

  return (
    <ProjectContext.Provider value={value}>
      {children}
    </ProjectContext.Provider>
  );
}

export function useProject() {
  const context = useContext(ProjectContext);
  if (!context) throw new Error('useProject must be used within ProjectProvider');
  return context;
}

export default ProjectContext;
