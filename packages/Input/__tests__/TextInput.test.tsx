import '@testing-library/jest-dom';

import { render, screen } from '@testing-library/react';

import React from 'react';
import { TextInput } from '../src/view/Text/Input';
import { DisplayErrorAs, InputState, InputType, LayoutType, TextInputClasses } from '../src/types';

const variant = { container: '', label: '', input: '', icon: '', message: '' };
const classes: TextInputClasses = { warning: variant, error: variant, loading: variant, success: variant };

const renderTextInput = (override = {}) =>
  render(
    <TextInput
      label="Email"
      layout={LayoutType.Vertical}
      placeholder=""
      classes={classes}
      errorMessage=""
      displayError={DisplayErrorAs.Message}
      currentState={InputState.Success}
      type={InputType.Text}
      name="email"
      {...override}
    />,
  );

describe('TextInput autofill', () => {
  test('blocks browser autofill by default', () => {
    renderTextInput();

    expect(screen.getByRole('textbox')).toHaveAttribute('autocomplete', 'blaze-field');
  });

  test('leaves autofill alone when allowAutofill is set', () => {
    renderTextInput({ allowAutofill: true });

    expect(screen.getByRole('textbox')).not.toHaveAttribute('autocomplete');
  });

  test('uses an explicit autoComplete value', () => {
    renderTextInput({ autoComplete: 'email' });

    expect(screen.getByRole('textbox')).toHaveAttribute('autocomplete', 'email');
  });
});
