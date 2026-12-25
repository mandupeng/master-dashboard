import { ChakraProvider, ColorModeScript } from '@chakra-ui/react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { dashboardTheme } from './theme/dashboardTheme';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ColorModeScript initialColorMode={dashboardTheme.config.initialColorMode} />
    <ChakraProvider theme={dashboardTheme}>
      <App />
    </ChakraProvider>
  </StrictMode>
);
