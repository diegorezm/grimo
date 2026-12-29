import { useAuthProviders } from "@grimo/client";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import Svg, { Path } from "react-native-svg";
import { Text } from "@/components/ui";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useAppCache, useAuthClient } from "@/providers/app-providers";

/**
 * "Continuar com Google" (system browser + `grimo://` deep link, handled by expoClient). When the
 * deployment has no Google credentials yet, the button stays visible but disabled, with a note.
 */
export function GoogleButton() {
  const theme = useTheme();
  const authClient = useAuthClient();
  const appCache = useAppCache();
  const providers = useAuthProviders();
  const available = providers.data?.google ?? false;
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setPending(true);
    setError(null);
    await appCache.clearForSignIn();
    const { error } = await authClient.signIn.social({ provider: "google", callbackURL: "/" });
    setPending(false);
    if (error) setError(error.message ?? "Não foi possível entrar com Google");
  }

  return (
    <View style={styles.root}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ disabled: !available || pending }}
        disabled={!available || pending}
        onPress={signIn}
        style={({ pressed }) => [
          styles.button,
          {
            borderColor: theme.border,
            backgroundColor: theme.surface,
            opacity: !available ? 0.55 : pressed || pending ? 0.7 : 1,
          },
        ]}
      >
        <GoogleMark />
        <Text variant="label">{pending ? "Abrindo o Google…" : "Continuar com Google"}</Text>
      </Pressable>
      {!available && !providers.isPending && (
        <Text variant="small" color="textMuted" style={styles.center}>
          Entrar com Google não está disponível no momento. Use seu email.
        </Text>
      )}
      {error && (
        <Text variant="small" color="danger" style={styles.center}>
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing[2] },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing[3],
    borderWidth: 1,
    borderRadius: radius.md,
    minHeight: 50,
  },
  center: { textAlign: "center" },
});

/** Google's "G" in its own colors (brand mark, not a theme color). */
function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#4285F4"
        d="M22.5 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h5.9c-.3 1.4-1 2.5-2.2 3.3v2.7h3.5c2.1-1.9 3.3-4.7 3.3-8z"
      />
      <Path
        fill="#34A853"
        d="M12 23c3 0 5.5-1 7.2-2.7l-3.5-2.7c-1 .7-2.2 1.1-3.7 1.1-2.9 0-5.3-1.9-6.2-4.5H2.2v2.8C4 20.5 7.7 23 12 23z"
      />
      <Path
        fill="#FBBC05"
        d="M5.8 14.2c-.2-.7-.4-1.4-.4-2.2s.1-1.5.4-2.2V7H2.2C1.4 8.5 1 10.2 1 12s.4 3.5 1.2 5l3.6-2.8z"
      />
      <Path
        fill="#EA4335"
        d="M12 5.4c1.6 0 3.1.6 4.2 1.7l3.1-3.1C17.5 2.1 15 1 12 1 7.7 1 4 3.5 2.2 7l3.6 2.8c.9-2.6 3.3-4.4 6.2-4.4z"
      />
    </Svg>
  );
}
