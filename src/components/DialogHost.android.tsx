import { AlertDialog, Host, Text, TextButton } from '@expo/ui/jetpack-compose';

import { colors, fonts } from '@/constants/theme';
import { closeDialog, useDialog } from '@/lib/dialog';

const titleStyle = { fontFamily: fonts.mono, fontWeight: '700', fontSize: 20 } as const;
const bodyStyle = { fontFamily: fonts.sans, fontSize: 16 } as const;
const buttonStyle = { fontFamily: fonts.mono, fontWeight: '700', fontSize: 15 } as const;
const buttonColors = { contentColor: colors.accent };

/** The app's dialog, as a Material 3 AlertDialog (Expo UI, Jetpack Compose). Follows Material You colours. */
export function DialogHost() {
  const dialog = useDialog();
  if (!dialog) return null;
  const { id, title, message, confirmLabel, onConfirm } = dialog;
  const close = () => closeDialog(id);

  return (
    <Host matchContents>
      <AlertDialog
        onDismissRequest={close}
        colors={{
          containerColor: colors.surfaceRaised,
          titleContentColor: colors.text,
          textContentColor: colors.textMuted,
        }}
      >
        <AlertDialog.Title>
          <Text style={titleStyle}>{title}</Text>
        </AlertDialog.Title>
        {message ? (
          <AlertDialog.Text>
            <Text style={bodyStyle}>{message}</Text>
          </AlertDialog.Text>
        ) : null}
        <AlertDialog.ConfirmButton>
          <TextButton
            colors={buttonColors}
            onClick={() => {
              close();
              onConfirm?.();
            }}
          >
            <Text style={buttonStyle}>{onConfirm ? (confirmLabel ?? 'OK') : 'OK'}</Text>
          </TextButton>
        </AlertDialog.ConfirmButton>
        {onConfirm ? (
          <AlertDialog.DismissButton>
            <TextButton colors={buttonColors} onClick={close}>
              <Text style={buttonStyle}>Cancel</Text>
            </TextButton>
          </AlertDialog.DismissButton>
        ) : null}
      </AlertDialog>
    </Host>
  );
}
