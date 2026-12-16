import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { router } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react-native";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { COLORS, FONTS } from "@/theme/tokens";
import {
  ActionButton,
  AppScreen,
  Card,
  EmptyState,
  ScreenHeader,
  SkeletonBox,
  StatusBadge,
} from "@/components/ui/Primitives";
import { PlaceCallSheet } from "@/components/ui/PlaceCallSheet";

export default function AgentsScreen() {
  const { org } = useOrg();
  const [callOpen, setCallOpen] = useState(false);

  const agents = useQuery({
    queryKey: ["mobile-agents", org.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("voice_agents")
        .select("id, name, language, voice, purpose, status, greeting")
        .eq("organization_id", org.id)
        .order("created_at", { ascending: false })
        .limit(60);
      if (error) throw error;
      return data ?? [];
    },
  });

  return (
    <AppScreen refreshing={agents.isRefetching} onRefresh={() => void agents.refetch()}>
      <ScreenHeader
        title="Voice Agents"
        subtitle="Workspace AI calling assistants."
        showBack
        right={
          <ActionButton
            label="Build"
            icon={<Plus size={15} color={COLORS.primaryForeground} />}
            onPress={() => router.push("/(app)/(tabs)/agent-builder")}
            style={{ height: 36, paddingHorizontal: 14 }}
          />
        }
      />

      {agents.isLoading ? (
        <SkeletonBox height={100} />
      ) : !agents.data?.length ? (
        <EmptyState
          title="No voice agents yet"
          description="Use the conversational Agent Builder to create your first voice agent."
          action={<ActionButton label="Open Builder" onPress={() => router.push("/(app)/(tabs)/agent-builder")} />}
        />
      ) : (
        agents.data.map((a) => (
          <Card key={a.id} style={{ gap: 6 }}>
            <View style={styles.rowBetween}>
              <Text style={styles.title}>{a.name}</Text>
              <StatusBadge value={a.status} />
            </View>
            <Text style={styles.meta}>
              {a.language} · Voice: {a.voice} · Purpose: {a.purpose}
            </Text>
            {a.greeting ? <Text style={styles.greeting}>"{a.greeting}"</Text> : null}
          </Card>
        ))
      )}

      <ActionButton label="Test call an active agent" variant="outline" onPress={() => setCallOpen(true)} />
      <PlaceCallSheet visible={callOpen} onClose={() => setCallOpen(false)} />
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  rowBetween: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: 8 },
  title: { flex: 1, fontFamily: FONTS.sansBold, fontSize: 15.5, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground },
  greeting: { fontFamily: FONTS.serifAccent, fontSize: 15, color: COLORS.foreground, marginTop: 2 },
});
