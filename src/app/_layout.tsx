import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React from 'react';
import { AuthProvider, useAuth } from '@/modules/auth/hooks/useAuth';
import { PastelColors } from '@/shared/theme/pastelColors';

function NavegacionPrincipal() {
  const { usuario } = useAuth();
  const autenticado = Boolean(usuario);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: PastelColors.lavanda },
        headerTintColor: PastelColors.textoPrincipal,
        headerTitleStyle: { fontWeight: '900', fontSize: 16 },
        headerShadowVisible: false,
        contentStyle: { backgroundColor: PastelColors.fondo },
      }}
    >
      <Stack.Screen
        name="index"
        options={{
          title: '🏘️ QUITaronLUZ',
          headerShown: autenticado,
        }}
      />
      <Stack.Screen name="login" options={{ headerShown: false }} />
      <Stack.Screen name="registro" options={{ title: '📝 Crear Cuenta Vecinal' }} />
      <Stack.Screen name="mapa" options={{ title: '🗺️ Mapa y Consenso 3/3' }} />
      <Stack.Screen name="reportar" options={{ title: '⚡ Nuevo Reporte' }} />
      <Stack.Screen name="perifericos" options={{ title: '📡 Sensores y QR' }} />
      <Stack.Screen name="perfil" options={{ title: '🪪 Credencial y Huella' }} />
      <Stack.Screen name="chat-barrio" options={{ title: '💬 Chat por Barrio' }} />
      <Stack.Screen name="juegos" options={{ title: '🎮 Salón de Juegos' }} />
      <Stack.Screen name="eventos" options={{ title: '📅 Agenda de Eventos' }} />
      <Stack.Screen name="emprende" options={{ title: '🛍️ Vecino Emprende' }} />
      <Stack.Screen name="zonas" options={{ title: '📍 Zonas de Quito' }} />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="dark" />
      <NavegacionPrincipal />
    </AuthProvider>
  );
}