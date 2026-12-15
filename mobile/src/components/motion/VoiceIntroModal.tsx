import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { AudioLines, Globe2, Play, ShieldCheck, Sparkles, X } from "lucide-react-native";
import { COLORS, FONTS, RADIUS, SHADOWS } from "@/theme/tokens";
import { ActionButton } from "@/components/ui/Primitives";
import { MotionPressable, RiseIn } from "@/components/motion/RiseIn";

export function VoiceIntroModal({
  visible,
  onDismiss,
}: {
  visible: boolean;
  onDismiss: () => void;
}) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDismiss}>
      <View style={styles.backdrop}>
        <RiseIn style={[styles.card, SHADOWS.float]}>
          <Pressable onPress={onDismiss} style={styles.closeX}>
            <X size={18} color={COLORS.mutedForeground} />
          </Pressable>

          <Text style={styles.title}>Introducing Yulabs Voice</Text>
          <Text style={styles.subtitle}>Our fastest multilingual calling & CRM sync workflow</Text>

          <View style={styles.previewRow}>
            <View style={[styles.miniTile, { backgroundColor: "#ec4899" }]}>
              <Text style={styles.tileLabel}>Expressive</Text>
            </View>
            <View style={[styles.miniTile, styles.miniTileCenter, { backgroundColor: "#2563eb" }]}>
              <View style={styles.playCircle}>
                <Play size={13} color={COLORS.primary} />
              </View>
              <Text style={styles.tileLabel}>Natural</Text>
            </View>
            <View style={[styles.miniTile, { backgroundColor: "#ea580c" }]}>
              <Text style={styles.tileLabel}>Sales Pro</Text>
            </View>
          </View>

          <View style={styles.scriptBox}>
            <Text style={styles.scriptText}>
              <Text style={styles.tag}>[warm]</Text> Namaste{" "}
              <Text style={styles.tag}>{"{{customer_name}}"}</Text>, calling regarding your policy renewal.{" "}
              <Text style={styles.tag}>[pause]</Text> Would you like me to send the payment link now?
            </Text>
          </View>

          <View style={{ gap: 10 }}>
            {[
              { icon: Sparkles, text: "Expressive bilingual voice control" },
              { icon: AudioLines, text: "Auto-extracted CRM answers & transcripts" },
              { icon: ShieldCheck, text: "Built-in consent & DNC compliance" },
              { icon: Globe2, text: "11 Indian languages supported natively" },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <View key={row.text} style={styles.featureRow}>
                  <Icon size={16} color={COLORS.mutedForeground} />
                  <Text style={styles.featureText}>{row.text}</Text>
                </View>
              );
            })}
          </View>

          <View style={styles.actionsRow}>
            <MotionPressable
              scaleTo={0.97}
              containerStyle={{ flex: 1 }}
              onPress={() => {
                onDismiss();
                router.push("/(app)/(tabs)/agent-builder");
              }}
              style={styles.secondaryBtn}
            >
              <Text style={styles.secondaryBtnText}>Try Builder</Text>
            </MotionPressable>
            <ActionButton label="Got it" onPress={onDismiss} style={{ flex: 1 }} />
          </View>
        </RiseIn>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  actionsRow: { flexDirection: "row", gap: 10, marginTop: 2 },
  secondaryBtn: {
    height: 44,
    borderRadius: RADIUS.pill,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: COLORS.card,
  },
  secondaryBtnText: { fontFamily: FONTS.sansSemiBold, fontSize: 14, color: COLORS.foreground },
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(10,10,10,0.46)",
    justifyContent: "center",
    padding: 18,
  },
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 20,
    gap: 14,
  },
  closeX: { position: "absolute", top: 14, right: 14, zIndex: 2, padding: 6 },
  title: { fontFamily: FONTS.sansBold, fontSize: 21, color: COLORS.foreground, textAlign: "center", marginTop: 6 },
  subtitle: { fontFamily: FONTS.sans, fontSize: 13, color: COLORS.mutedForeground, textAlign: "center" },
  previewRow: { flexDirection: "row", gap: 8, justifyContent: "center", marginVertical: 4 },
  miniTile: {
    flex: 1,
    height: 82,
    borderRadius: 14,
    padding: 8,
    justifyContent: "flex-end",
    alignItems: "center",
  },
  miniTileCenter: {
    transform: [{ scale: 1.05 }],
    justifyContent: "center",
    gap: 8,
  },
  playCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  tileLabel: { fontFamily: FONTS.sansSemiBold, fontSize: 12, color: "#ffffff" },
  scriptBox: {
    backgroundColor: COLORS.secondary,
    borderRadius: RADIUS.md,
    padding: 12,
  },
  scriptText: { fontFamily: FONTS.sans, fontSize: 12.5, lineHeight: 19, color: COLORS.foreground },
  tag: { fontFamily: FONTS.monoMedium, color: "#c2410c" },
  featureRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  featureText: { fontFamily: FONTS.sansMedium, fontSize: 13.5, color: COLORS.foreground },
});
