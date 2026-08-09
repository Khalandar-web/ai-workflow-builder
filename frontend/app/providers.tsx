'use client';

import React, { ReactNode, useEffect, useState } from 'react';
import { ApolloClient, InMemoryCache, ApolloProvider, HttpLink, split, ApolloLink } from '@apollo/client';
import { GraphQLWsLink } from '@apollo/client/link/subscriptions';
import { createClient } from 'graphql-ws';
import { getMainDefinition } from '@apollo/client/utilities';
import { AuthProvider, useAuth } from '@/lib/auth-context';
import { OrgProvider } from '@/lib/org-context';

const HASURA_GRAPHQL_URL = "http://localhost:1337/v1/graphql";
const HASURA_WS_URL = "ws://localhost:1337/v1/graphql";
const ADMIN_SECRET = "nhost-admin-secret";

function ApolloWrapper({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [client, setClient] = useState<ApolloClient<any> | null>(null);

  useEffect(() => {
    // Determine headers
    let headers: Record<string, string> = {
      'x-hasura-admin-secret': ADMIN_SECRET,
    };

    if (user) {
      headers['x-hasura-user-id'] = user.id;
      headers['x-hasura-role'] = 'user';
    }

    const httpLink = new HttpLink({
      uri: HASURA_GRAPHQL_URL,
      headers
    });

    const wsLink = new GraphQLWsLink(
      createClient({
        url: HASURA_WS_URL,
        connectionParams: {
          headers
        }
      })
    );

    const splitLink = split(
      ({ query }) => {
        const definition = getMainDefinition(query);
        return (
          definition.kind === 'OperationDefinition' &&
          definition.operation === 'subscription'
        );
      },
      wsLink,
      httpLink
    );

    // Disable caching for demo since we frequently rely on direct DB hits and auth context changes
    const newClient = new ApolloClient({
      link: splitLink,
      cache: new InMemoryCache(),
      defaultOptions: {
        watchQuery: {
          fetchPolicy: 'network-only',
        },
        query: {
          fetchPolicy: 'network-only',
        },
      }
    });

    setClient(newClient);
  }, [user]);

  if (!client) {
    return <div>Loading...</div>; // Or a better loading state
  }

  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}

export function Providers({ children }: { children: ReactNode }) {
  return (
    <AuthProvider>
      <ApolloWrapper>
        <OrgProvider>
          {children}
        </OrgProvider>
      </ApolloWrapper>
    </AuthProvider>
  );
}
