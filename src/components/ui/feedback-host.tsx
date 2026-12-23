
import { AppDialog } from '@/components/ui/app-dialog';
import { AppToast } from '@/components/ui/app-toast';

/**
 * Renders the global custom dialog and toast overlays once at the app root.
 */
export function FeedbackHost() {
  return (
    <>
      <AppDialog />
      <AppToast />
    </>
  );
}
