import { StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/lib/supabase";
import { useOrg } from "@/lib/org";
import { shortDate } from "@/lib/format";
import { COLORS, FONTS } from "@/theme/tokens";
import { AppScreen, Card, EmptyState, ScreenHeader, SkeletonBox, StatusBadge } from "@/components/ui/Primitives";

export default function KycScreen() {
  const { org } = useOrg();

  const kycQuery = useQuery({
    queryKey: ["mobile-kyc", org.id],
    queryFn: async () => {
      const [clients, orgVerify] = await Promise.all([
        supabase
          .from("client_kyc")
          .select("id, full_name, status, pan_number, created_at")
          .eq("organization_id", org.id)
          .order("created_at", { ascending: false })
          .limit(50),
        supabase
          .from("organization_verifications")
          .select("id, status, submitted_at, reviewed_at")
          .eq("organization_id", org.id)
          .maybeSingle(),
      ]);
      if (clients.error) throw clients.error;
      return { clients: clients.data ?? [], orgVerify: orgVerify.data };
    },
  });

  return (
    <AppScreen refreshing={kycQuery.isRefetching} onRefresh={() => void kycQuery.refetch()}>
      <ScreenHeader
        title="KYC & Verification"
        subtitle="Workspace compliance & client verification records."
        showBack
      />

      {kycQuery.isLoading ? (
        <SkeletonBox height={100} />
      ) : (
        <>
          <Card style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Workspace Owner Verification</Text>
              <Text style={styles.meta}>
                {kycQuery.data?.orgVerify?.submitted_at
                  ? `Submitted ${shortDate(kycQuery.data.orgVerify.submitted_at)}`
                  : "Submit Aadhaar & PAN on web settings if pending"}
              </Text>
            </View>
            <StatusBadge value={kycQuery.data?.orgVerify?.status ?? "unverified"} />
          </Card>

          <Text style={styles.sectionHeading}>Client KYC records</Text>
          {!kycQuery.data?.clients.length ? (
            <EmptyState title="No client KYC records" description="Customer KYC submissions appear here." />
          ) : (
            kycQuery.data.clients.map((c) => (
              <Card key={c.id} style={styles.row}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.title}>{c.full_name || "Client"}</Text>
                  <Text style={styles.meta}>
                    {c.pan_number ? `PAN ••••${c.pan_number.slice(-4)}` : "Pending doc"} · {shortDate(c.created_at)}
                  </Text>
                </View>
                <StatusBadge value={c.status} />
              </Card>
            ))
          )}
        </>
      )}
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  sectionHeading: { fontFamily: FONTS.sansBold, fontSize: 15, color: COLORS.foreground, marginTop: 4 },
  row: { flexDirection: "row", alignItems: "center", gap: 10 },
  title: { fontFamily: FONTS.sansBold, fontSize: 14.5, color: COLORS.foreground },
  meta: { fontFamily: FONTS.sans, fontSize: 12.5, color: COLORS.mutedForeground, marginTop: 2 },
});
