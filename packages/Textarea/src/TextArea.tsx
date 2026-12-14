import { buildClassNames, ErrorMessage } from '@blaze-react/utils';
import Tooltip from '@blaze-react/tooltip';
import React, { FunctionComponent, TextareaHTMLAttributes, useEffect, useState } from 'react';

// Chrome ignores autocomplete="off" but shows no suggestions for a token it doesn't recognise.
const AUTOFILL_OFF = 'blaze-field';

interface ITextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  required?: boolean;
  limit?: number;
  onChange: (...args: any[]) => void;
  value?: string;
  error?: boolean;
  validationMessage?: string | JSX.Element;
  placeholder?: string;
  tooltip?: any | string | JSX.Element;
  allowAutofill?: boolean;
}
const Textarea: FunctionComponent<ITextareaProps> = ({
  value,
  label,
  limit,
  onChange,
  error,
  validationMessage,
  required,
  tooltip = {},
  allowAutofill = false,
  autoComplete,
  ...attrs
}) => {
  const [content, setContent] = useState<string>('');
  useEffect(() => setContent(value || ''), [value]);
  const handleChange = (event: React.ChangeEvent<HTMLTextAreaElement>): void => {
    let {
      target: { value: newContent },
    } = event;
    if (limit && newContent.length > limit) {
      newContent = newContent.slice(0, limit);
    }
    setContent(newContent);
    onChange({ event, value: newContent });
  };
  const requiredClassName: string = buildClassNames({ required });
  const total: number = !limit ? 0 : limit - content.length;
  const fieldName = attrs.id || `textarea-${attrs.name}`;
  return (
    <div className="form-field form-field--textarea">
      {label && (
        <label htmlFor={fieldName} className={requiredClassName}>
          {label}<Tooltip {...tooltip} />
        </label>
      )}
      <textarea
        value={content}
        rows={attrs.rows}
        cols={attrs.cols}
        onChange={handleChange}
        required={required}
        id={fieldName}
        autoComplete={autoComplete ?? (allowAutofill ? undefined : AUTOFILL_OFF)}
        {...attrs}
      />
      {!!limit && <span>{total}</span>}
      {error && <ErrorMessage message={validationMessage} />}
    </div>
  );
};

Textarea.defaultProps = {
  error: false,
  label: '',
  limit: 0,
  placeholder: '',
  required: false,
  validationMessage: 'This field is required',
  value: '',
};

export default Textarea;
