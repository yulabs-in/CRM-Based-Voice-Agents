import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { Check, ChevronDown, ChevronRight, Copy, RotateCcw, Sparkles, ThumbsDown, ThumbsUp } from "lucide-react-native";
import { COLORS, FONTS, RADIUS } from "@/theme/tokens";
import { triggerHaptic } from "@/components/ui/Primitives";
import { VoiceOrb } from "@/components/ui/VoiceOrb";

export type TraceRow = {
  id: string;
  label: string;
  status: "pending" | "active" | "done";
};

export function ThinkingTrace({
  activeLabel,
  doneLabel,
  rows,
  isDone,
}: {
  activeLabel: string;
  doneLabel: string;
  rows: TraceRow[];
  isDone: boolean;
}) {
  const [expanded, setExpanded] = useState(!isDone);
  const [seconds, setSeconds] = useState(1);

  useEffect(() => {
    if (isDone) {
      setExpanded(false);
      return;
    }
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [isDone]);

  return (
    <View style={styles.traceBox}>
      <Pressable
        onPress={() => {
          triggerHaptic();
          setExpanded((v) => !v);
        }}
        style={styles.traceHeader}
      >
        <View style={styles.traceTitleRow}>
          <VoiceOrb tone="orange" size={16} pulse={!isDone} />
          <Sparkles size={13} color={COLORS.mutedForeground} />
          <Text style={styles.traceTitle}>
            {isDone ? `${doneLabel} (${seconds}s)` : `${activeLabel} (${seconds}s)`}
          </Text>
        </View>
        {expanded ? (
          <ChevronDown size={15} color={COLORS.mutedForeground} />
        ) : (
          <ChevronRight size={15} color={COLORS.mutedForeground} />
        )}
      </Pressable>
      {expanded ? (
        <View style={styles.traceRows}>
          {rows.map((row) => (
            <View key={row.id} style={styles.traceRow}>
              <View
                style={[
                  styles.traceDot,
                  row.status === "done"
                    ? { backgroundColor: COLORS.success }
                    : row.status === "active"
                      ? { backgroundColor: COLORS.orbOrange }
                      : { backgroundColor: COLORS.borderStrong },
                ]}
              />
              <Text
                style={[
                  styles.traceRowText,
                  row.status === "done" && { color: COLORS.foreground },
                ]}
              >
                {row.label}
              </Text>
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export function SelectionActionsBar({
  onCopy,
  onRegenerate,
  sourcesCount,
}: {
  onCopy: () => void;
  onRegenerate?: () => void;
  sourcesCount?: number;
}) {
  const [copied, setCopied] = useState(false);
  const [vote, setVote] = useState<"up" | "down" | null>(null);

  return (
    <View style={styles.actionsRow}>
      <Pressable
        onPress={() => {
          triggerHaptic();
          onCopy();
          setCopied(true);
          setTimeout(() => setCopied(false), 1400);
        }}
        style={styles.actionChip}
      >
        {copied ? (
          <Check size={13} color={COLORS.success} />
        ) : (
          <Copy size={13} color={COLORS.mutedForeground} />
        )}
      </Pressable>
      {onRegenerate ? (
        <Pressable
          onPress={() => {
            triggerHaptic();
            onRegenerate();
          }}
          style={styles.actionChip}
        >
          <RotateCcw size={13} color={COLORS.mutedForeground} />
        </Pressable>
      ) : null}
      <Pressable
        onPress={() => {
          triggerHaptic();
          setVote((v) => (v === "up" ? null : "up"));
        }}
        style={[styles.actionChip, vote === "up" && styles.actionChipActive]}
      >
        <ThumbsUp size={13} color={vote === "up" ? COLORS.primary : COLORS.mutedForeground} />
      </Pressable>
      <Pressable
        onPress={() => {
          triggerHaptic();
          setVote((v) => (v === "down" ? null : "down"));
        }}
        style={[styles.actionChip, vote === "down" && styles.actionChipActive]}
      >
        <ThumbsDown size={13} color={vote === "down" ? COLORS.destructive : COLORS.mutedForeground} />
      </Pressable>
      {sourcesCount ? (
        <View style={styles.sourcePill}>
          <View style={[styles.miniDot, { backgroundColor: COLORS.orbOrange }]} />
          <View style={[styles.miniDot, { backgroundColor: COLORS.orbViolet }]} />
          <Text style={styles.sourceText}>{sourcesCount} script signals</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  traceBox: {
    borderRadius: RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    backgroundColor: COLORS.secondary,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 8,
  },
  traceHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  traceTitleRow: { flexDirection: "row", alignItems: "center", gap: 6, flex: 1 },
  traceTitle: {
    fontFamily: FONTS.sansMedium,
    fontSize: 12,
    color: COLORS.mutedForeground,
  },
  traceRows: { marginTop: 8, gap: 6, paddingLeft: 4 },
  traceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  traceDot: { width: 6, height: 6, borderRadius: 3 },
  traceRowText: { fontFamily: FONTS.sans, fontSize: 12, color: COLORS.mutedForeground },
  actionsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 8,
    flexWrap: "wrap",
  },
  actionChip: {
    width: 28,
    height: 28,
    borderRadius: 8,
    backgroundColor: COLORS.secondary,
    alignItems: "center",
    justifyContent: "center",
  },
  actionChipActive: {
    backgroundColor: COLORS.card,
    borderWidth: 1,
    borderColor: COLORS.borderStrong,
  },
  sourcePill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: RADIUS.pill,
    backgroundColor: COLORS.secondary,
    marginLeft: 4,
  },
  miniDot: { width: 6, height: 6, borderRadius: 3 },
  sourceText: { fontFamily: FONTS.sansMedium, fontSize: 11, color: COLORS.mutedForeground },
});
