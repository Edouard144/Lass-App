import { ChakraProvider, extendTheme } from '@chakra-ui/react';
import { PropsWithChildren } from 'react';
import { AuthProvider } from './AuthProvider';

const theme = extendTheme({
  initialColorMode: 'light',
  useSystemColorMode: false,
});

export function AppProviders({ children }: PropsWithChildren) {
  return (
    <ChakraProvider theme={theme}>
      <AuthProvider>{children}</AuthProvider>
    </ChakraProvider>
  );
}


