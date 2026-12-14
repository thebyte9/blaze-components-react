import React from 'react';
import { DisplayErrorAs, InputState, TextInputProps } from '../../types';
import { ErrorMessage } from './ErrorMessage';
import { ErrorIcon } from './Icons/ErrorIcon';
import { LoadingIcon } from './Icons/LoadingIcon';
import { SuccessIcon } from './Icons/SuccessIcon';
import { WarningIcon } from './Icons/WarningIcon';
import Tooltip from '@blaze-react/tooltip';
import { AUTOFILL_OFF } from '../../constants';

interface ExtendedTextInputProps extends TextInputProps {
  tooltip?: any | string | JSX.Element;
}

export const TextInput = ({
  placeholder,
  label = 'Label',
  currentState,
  errorMessage,
  displayError,
  classes,
  icon,
  id,
  name,
  tooltip = {},
  allowAutofill = false,
  ...rest
}: ExtendedTextInputProps): JSX.Element => {
  const iconProps = {
    classes: classes,
    currentState: currentState,
  };

  const fieldName = `input-${name || id || rest.type}`

  return (
    <>
      <label data-testid="input-label" className={classes[currentState].container} htmlFor={fieldName}>
        <span className={classes[currentState].label}> {label} <Tooltip {...tooltip} /></span>
        {currentState === InputState.Error &&
          displayError === DisplayErrorAs.Icon &&
          (icon ?? <ErrorIcon {...iconProps} />)}
        {currentState === InputState.Loading && (icon ?? <LoadingIcon {...iconProps} />)}
        {currentState === InputState.Warning && (icon ?? <WarningIcon {...iconProps} />)}
        {currentState === InputState.Success && (icon ?? <SuccessIcon {...iconProps} />)}

        <input
          className={classes[currentState].input}
          placeholder={placeholder}
          autoComplete={allowAutofill ? undefined : AUTOFILL_OFF}
          loading={currentState === InputState.Loading}
          {...rest}
          id={fieldName}
        />
      </label>
      {currentState === InputState.Error && displayError === DisplayErrorAs.Message && (
        <ErrorMessage classes={classes.error.message} message={errorMessage} />
      )}
    </>
  );
};
