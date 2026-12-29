import { continueWithEmail } from "@grimo/client";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { Button, Input, Text } from "@/components/ui";
import { radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useAppCache, useAuthClient } from "@/providers/app-providers";
import { ForgotPasswordForm } from "./forgot-password-form";
import { GoogleButton } from "./google-button";

/**
 * Sign in and sign up are the same form: email + password (or Google), validated with the core
 * schemas. An email that isn't an account yet becomes one; the root layout then shows the setup
 * screen (name and @) before the tabs. Lives in the glass sheet of the sign-in screen.
 */
export function SignInForm() {
  const theme = useTheme();
  const authClient = useAuthClient();
  const appCache = useAppCache();
  const [form, setForm] = useState({ email: "", password: "" });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  /** Nothing matched: waiting for the reader to confirm that this email gets a new account. */
  const [newAccountEmail, setNewAccountEmail] = useState<string | null>(null);
  const [forgot, setForgot] = useState(false);
  // Editing a field cancels the confirmation: it was about the email on screen when it appeared.
  const set = (key: keyof typeof form) => (value: string) => {
    setNewAccountEmail(null);
    setForm({ ...form, [key]: value });
  };

  async function submit(confirmedNew = false) {
    setPending(true);
    setError(null);
    const outcome = await continueWithEmail(authClient, form, { confirmedNew });
    setPending(false);
    if (outcome.status === "error") {
      setNewAccountEmail(null);
      return setError(outcome.message);
    }
    if (outcome.status === "confirm-new") return setNewAccountEmail(outcome.email);
    // New session: start from an empty cache so nothing from a previous account shows up.
    await appCache.clearForSignIn();
  }

  if (forgot) return <ForgotPasswordForm onBack={() => setForgot(false)} />;

  const field = { backgroundColor: theme.surface, borderColor: theme.border };

  return (
    <View style={styles.root}>
      <GoogleButton />
      <Text variant="label" color="textMuted" style={styles.center}>
        ou com email
      </Text>
      <Input
        accessibilityLabel="Email"
        placeholder="voce@exemplo.com"
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        value={form.email}
        onChangeText={set("email")}
        style={[styles.input, field]}
      />
      <View>
        <Input
          accessibilityLabel="Senha"
          placeholder="Senha (8 ou mais)"
          secureTextEntry={!showPassword}
          autoComplete="current-password"
          textContentType="password"
          value={form.password}
          onChangeText={set("password")}
          onSubmitEditing={() => submit()}
          returnKeyType="go"
          style={[styles.input, styles.password, field]}
        />
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={showPassword ? "Esconder a senha" : "Mostrar a senha"}
          onPress={() => setShowPassword(!showPassword)}
          hitSlop={8}
          style={styles.toggle}
        >
          <Text variant="label" color="accentInk">
            {showPassword ? "esconder" : "mostrar"}
          </Text>
        </Pressable>
      </View>
      {error && <Text color="danger">{error}</Text>}
      {newAccountEmail ? (
        <View style={styles.root}>
          <Text>
            Esse email e essa senha não batem com nenhuma conta. Quer criar uma conta nova com{" "}
            {newAccountEmail}?
          </Text>
          <PrimaryButton
            title={pending ? "Um instante…" : "Criar conta"}
            onPress={() => submit(true)}
            disabled={pending}
          />
          <Button
            title="Corrigir"
            variant="ghost"
            onPress={() => setNewAccountEmail(null)}
            disabled={pending}
          />
        </View>
      ) : (
        <PrimaryButton
          title={pending ? "Um instante…" : "Continuar"}
          onPress={() => submit()}
          disabled={pending}
        />
      )}
      <View style={styles.footer}>
        <Pressable accessibilityRole="button" onPress={() => setForgot(true)} hitSlop={8}>
          <Text variant="label">Esqueci minha senha</Text>
        </Pressable>
        <Text variant="small" color="textMuted">
          Sem conta? A gente cria.
        </Text>
      </View>
    </View>
  );
}

/** The app's primary button: rose → lavender, like the web `Button`. */
function PrimaryButton({
  title,
  onPress,
  disabled,
}: {
  title: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  const theme = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.primary,
        {
          backgroundImage: `linear-gradient(135deg, ${theme.accentStart} 0%, ${theme.accent} 100%)`,
          shadowColor: theme.accent,
          opacity: pressed || disabled ? 0.75 : 1,
        },
      ]}
    >
      <Text variant="label" color="accentForeground">
        {title}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { gap: spacing[3] },
  center: { textAlign: "center" },
  input: { minHeight: 50, borderRadius: radius.md },
  password: { paddingRight: 96 },
  toggle: {
    position: "absolute",
    right: spacing[3],
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
  primary: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 8 },
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    flexWrap: "wrap",
    gap: spacing[2],
    paddingTop: spacing[1],
  },
});
