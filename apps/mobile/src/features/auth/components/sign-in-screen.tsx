import { ScrollView, StyleSheet, View } from "react-native";
import Animated, { FadeInDown, ReduceMotion } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Text } from "@/components/ui";
import { Fonts, radius, spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { DrawnLogo } from "./drawn-logo";
import { ReadingLight } from "./reading-light";
import { SignInForm } from "./sign-in-form";

const LOGO_TOP = 56;
const LOGO = 164;

/**
 * "Hora de ler.": the reading lamp switches on, the logo draws itself in a line of light and the
 * sign-in rises in a glass sheet. Follows the theme (light page or the journal by lamplight).
 * The form can be used right away: the motion never waits for anything.
 */
export function SignInScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const logoCenter = insets.top + LOGO_TOP + LOGO / 2;

  return (
    <View style={[styles.root, { backgroundColor: theme.background }]}>
      <ReadingLight centerY={logoCenter} />
      <ScrollView
        contentContainerStyle={[styles.content, { paddingTop: insets.top + LOGO_TOP }]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.top}>
          <DrawnLogo size={LOGO} />
          <Animated.View
            entering={FadeInDown.delay(1100)
              .duration(500)
              .withInitialValues({ opacity: 0, transform: [{ translateY: 14 }] })
              .reduceMotion(ReduceMotion.System)}
            style={styles.titles}
          >
            <Text style={styles.title}>Hora de ler.</Text>
            <Text color="textMuted" style={styles.subtitle}>
              Uma página por dia já conta.
            </Text>
          </Animated.View>
        </View>
        <Animated.View
          entering={FadeInDown.delay(500)
            .duration(550)
            .withInitialValues({ opacity: 0, transform: [{ translateY: 120 }] })
            .reduceMotion(ReduceMotion.System)}
          style={[
            styles.sheet,
            {
              backgroundColor: theme.glass,
              borderColor: theme.glassBorder,
              shadowColor: theme.shadow,
              paddingBottom: insets.bottom + spacing[5],
            },
          ]}
        >
          <SignInForm />
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  content: { flexGrow: 1, justifyContent: "space-between", gap: spacing[8] },
  top: { alignItems: "center", gap: spacing[6], paddingHorizontal: spacing[5] },
  titles: { alignItems: "center", gap: spacing[1] },
  title: { fontFamily: Fonts.serifBold, fontSize: 36, lineHeight: 42, textAlign: "center" },
  subtitle: {
    fontFamily: Fonts.serifItalic,
    fontSize: 18,
    lineHeight: 24,
    textAlign: "center",
  },
  sheet: {
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    borderTopWidth: 1,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[5],
    shadowOpacity: 1,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: -8 },
  },
});
