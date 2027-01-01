import { StyleSheet, View } from "react-native";

import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { ThemedText } from "@/components/ui/themed-text";
import {
  APP_STRINGS,
  ISSUE_STATUS_LABELS,
  ISSUE_TYPE_LABELS,
} from "@/constants/strings";
import { useTheme } from "@/hooks/use-theme";
import type { CustomerIssue } from "@/types/api";

interface OrderIssuesCardProps {
  issues: CustomerIssue[];
}

export function OrderIssuesCard({ issues }: OrderIssuesCardProps) {
  const { colors, radius, spacing } = useTheme();

  if (issues.length === 0) {
    return null;
  }

  return (
    <Card padding="md" style={{ gap: spacing.sm }}>
      <ThemedText variant="subtitle">
        {APP_STRINGS.orders.viewIssues}
      </ThemedText>
      {issues.map((issue) => (
        <View
          key={issue.id}
          style={{
            borderTopWidth: 1,
            borderTopColor: colors.border.subtle,
            paddingTop: spacing.sm,
            gap: spacing.xs,
          }}
        >
          <View style={styles.rowBetween}>
            <ThemedText variant="label">
              {ISSUE_TYPE_LABELS[issue.issueType]}
            </ThemedText>
            <Badge label={ISSUE_STATUS_LABELS[issue.status]} tone="info" />
          </View>
          <ThemedText variant="caption" color="secondary">
            {issue.description}
          </ThemedText>
          {issue.adminReply ? (
            <View
              style={{
                backgroundColor: colors.status.infoSoft,
                borderRadius: radius.md,
                paddingHorizontal: spacing.sm,
                paddingVertical: spacing.xs,
              }}
            >
              <ThemedText variant="small" color="info">
                {`${APP_STRINGS.issues.adminReply} ${issue.adminReply}`}
              </ThemedText>
            </View>
          ) : null}
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  rowBetween: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
});
