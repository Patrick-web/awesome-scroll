import { Alert, Button, Host, Text } from '@expo/ui/swift-ui';
import { useState } from 'react';
import { StyleSheet } from 'react-native';

import { closeDialog, useDialog, type Dialog } from '@/lib/dialog';

/**
 * The app's dialog, as a SwiftUI alert (Expo UI). Stays mounted so SwiftUI can animate it in and
 * out; the trigger is an empty view, since dialogs are opened from code with `showDialog`.
 */
export function DialogHost() {
  const dialog = useDialog();
  // Keep the last dialog's content while SwiftUI animates it away.
  const [shown, setShown] = useState<Dialog | null>(dialog);
  if (dialog && dialog !== shown) setShown(dialog);

  return (
    <Host style={styles.host} pointerEvents="none">
      <Alert
        title={shown?.title ?? ''}
        isPresented={dialog != null}
        onIsPresentedChange={(presented) => {
          if (!presented && dialog) closeDialog(dialog.id);
        }}
      >
        <Alert.Trigger>
          <Text> </Text>
        </Alert.Trigger>
        <Alert.Actions>
          {shown?.onConfirm ? (
            <>
              <Button label="Cancel" role="cancel" onPress={() => dialog && closeDialog(dialog.id)} />
              <Button
                label={shown.confirmLabel ?? 'OK'}
                role={shown.destructive ? 'destructive' : 'default'}
                onPress={() => {
                  if (dialog) closeDialog(dialog.id);
                  shown.onConfirm?.();
                }}
              />
            </>
          ) : (
            <Button label="OK" onPress={() => dialog && closeDialog(dialog.id)} />
          )}
        </Alert.Actions>
        {shown?.message ? (
          <Alert.Message>
            <Text>{shown.message}</Text>
          </Alert.Message>
        ) : null}
      </Alert>
    </Host>
  );
}

const styles = StyleSheet.create({
  host: { position: 'absolute', width: 1, height: 1, opacity: 0 },
});
