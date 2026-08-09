"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";

const HASURA_GRAPHQL_URL = process.env.NEXT_PUBLIC_HASURA_GRAPHQL_URL || "http://localhost:1337/v1/graphql";
const ADMIN_SECRET = process.env.NEXT_PUBLIC_HASURA_ADMIN_SECRET || "nhost-admin-secret";

export interface User {
  id: string;
  email: string;
  displayName?: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  signUp: (email: string, password?: string, displayName?: string) => Promise<void>;
  signIn: (email: string, password?: string) => Promise<void>;
  signOut: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const storedUser = localStorage.getItem("hasura-user");
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser));
      } catch (e) {
        console.error("Failed to parse stored user", e);
      }
    }
    setIsLoading(false);
  }, []);

  const saveUser = (newUser: User) => {
    setUser(newUser);
    localStorage.setItem("hasura-user", JSON.stringify(newUser));
  };

  const executeHasuraQuery = async (query: string, variables: any) => {
    const response = await fetch(HASURA_GRAPHQL_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-hasura-admin-secret": ADMIN_SECRET,
      },
      body: JSON.stringify({ query, variables }),
    });

    const result = await response.json();
    if (result.errors) {
      throw new Error(result.errors[0].message);
    }
    return result.data;
  };

  const signUp = async (email: string, password?: string, displayName?: string) => {
    setIsLoading(true);
    try {
      // In a real app, hash password and store it. Here we use demo auth logic without a password field
      // Or if the table has a password field, we can ignore it for now or store the plain password for demo purposes.
      // We will just create a user with email and display_name.
      const query = `
        mutation SignUp($email: String!, $displayName: String) {
          insert_auth_users_one(object: {email: $email, display_name: $displayName}) {
            id
            email
            display_name
          }
        }
      `;
      // Default to email prefix for displayName if not provided
      const finalDisplayName = displayName || email.split('@')[0];
      const data = await executeHasuraQuery(query, { email, displayName: finalDisplayName });
      const newUser = data.insert_auth_users_one;
      if (!newUser) throw new Error("Failed to sign up");
      
      saveUser({
        id: newUser.id,
        email: newUser.email,
        displayName: newUser.display_name,
      });
    } catch (error) {
      console.error(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signIn = async (email: string, password?: string) => {
    setIsLoading(true);
    try {
      const query = `
        query SignIn($email: String!) {
          auth_users(where: {email: {_eq: $email}}, limit: 1) {
            id
            email
            display_name
          }
        }
      `;
      const data = await executeHasuraQuery(query, { email });
      const users = data.auth_users;
      if (!users || users.length === 0) {
        throw new Error("User not found");
      }
      
      const foundUser = users[0];
      saveUser({
        id: foundUser.id,
        email: foundUser.email,
        displayName: foundUser.display_name,
      });
    } catch (error) {
      console.error(error);
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOut = () => {
    setUser(null);
    localStorage.removeItem("hasura-user");
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        signUp,
        signIn,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
