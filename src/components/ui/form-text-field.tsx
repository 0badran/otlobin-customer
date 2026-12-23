import {
  Controller,
  type Control,
  type FieldPath,
  type FieldValues,
} from 'react-hook-form';

import { TextField, type TextFieldProps } from '@/components/ui/text-field';

export interface FormTextFieldProps<TFieldValues extends FieldValues>
  extends Omit<TextFieldProps, 'value' | 'onChangeText' | 'onBlur' | 'error'> {
  control: Control<TFieldValues>;
  name: FieldPath<TFieldValues>;
  externalError?: string | null;
}

export function FormTextField<TFieldValues extends FieldValues>({
  control,
  name,
  externalError,
  ...rest
}: FormTextFieldProps<TFieldValues>) {
  return (
    <Controller
      control={control}
      name={name}
      render={({ field: { onChange, onBlur, value }, fieldState: { error } }) => (
        <TextField
          value={typeof value === 'string' ? value : String(value ?? '')}
          onChangeText={onChange}
          onBlur={onBlur}
          error={error?.message ?? externalError}
          {...rest}
        />
      )}
    />
  );
}
