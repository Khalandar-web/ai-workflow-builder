'use client';

import { createContext, useContext, useState, ReactNode } from 'react';

interface OrgContextType {
  selectedOrg: { id: string; name: string } | null;
  userRole: string | null;
  setSelectedOrg: (org: { id: string; name: string }, role: string) => void;
}

const OrgContext = createContext<OrgContextType>({
  selectedOrg: null,
  userRole: null,
  setSelectedOrg: () => {},
});

export const useOrg = () => useContext(OrgContext);

export const OrgProvider = ({ children }: { children: ReactNode }) => {
  const [selectedOrg, setSelectedOrgState] = useState<{ id: string; name: string } | null>(null);
  const [userRole, setUserRole] = useState<string | null>(null);

  const setSelectedOrg = (org: { id: string; name: string }, role: string) => {
    setSelectedOrgState(org);
    setUserRole(role);
  };

  return (
    <OrgContext.Provider value={{ selectedOrg, userRole, setSelectedOrg }}>
      {children}
    </OrgContext.Provider>
  );
};
