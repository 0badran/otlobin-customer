import { zodResolver } from '@hookform/resolvers/zod';
import { Stack, useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { ScrollView, StyleSheet } from 'react-native';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { FormTextField } from '@/components/ui/form-text-field';
import { ThemedView } from '@/components/ui/themed-view';
import { APP_STRINGS } from '@/constants/strings';
import { useCustomerMe, useUpdateCustomerName } from '@/hooks/fetch-hooks/use-customer';
import { useTheme } from '@/hooks/use-theme';
import { editProfileSchema, type EditProfileFormValues } from '@/schemas/forms';
import { showToast } from '@/stores/feedback-store';
import { getArabicErrorMessage } from '@/utils/api-errors';

export default function EditProfileScreen() {
  const { back } = useRouter();
  const { spacing } = useTheme();
  const { data } = useCustomerMe();
  const { mutateAsync: updateName, isPending, error } = useUpdateCustomerName();

  const { control, handleSubmit } = useForm<EditProfileFormValues>({
    resolver: zodResolver(editProfileSchema),
    defaultValues: { name: data?.customer.name ?? '' },
  });

  const onSubmit = async (values: EditProfileFormValues) => {
    try {
      await updateName(values.name);
      showToast({ message: 'تم تحديث الاسم بنجاح', tone: 'success' });
      back();
    } catch {
      // Handled below
    }
  };

  return (
    <ThemedView style={styles.flex}>
      <Stack.Screen options={{ title: APP_STRINGS.profile.editProfile }} />
      <ScrollView contentContainerStyle={{ padding: spacing.lg, gap: spacing.lg }}>
        <Card elevated style={{ gap: spacing.md }}>
          <FormTextField
            control={control}
            name="name"
            label="الاسم"
            externalError={error ? getArabicErrorMessage(error) : null}
          />
          <Button
            title={APP_STRINGS.common.save}
            loading={isPending}
            fullWidth
            size="lg"
            onPress={() => void handleSubmit(onSubmit)()}
          />
        </Card>
      </ScrollView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
});
