## Description

Create basic single-line input fields.

## Usage

- Required

```js
<Input
  label="Text input required"
  placeholder="Placeholder text"
  onChange={({ event, value }) => {}}
  modifier="full-width"
  validationMessage="Email address is required"
  error
  required
/>
```

- Disabled

```js
<Input
  label="Text input disabled"
  placeholder="Placeholder text"
  onChange={({ event, value }) => {}}
  type="password"
  hideTypeToggle
  disabled
/>
```

- Password toggle type

```js
<Input
  label="Password - show hide"
  placeholder="******"
  onChange={({ event, value }) => {}}
  type="password"
  value="Lorem ipsum"
/>
```

## API

##### Input can receive a number of `props` as follow:

| NAME              |   TYPE   |        DEFAULT         |
| :---------------- | :------: | :--------------------: |
| label             |  String  |         empty          |
| type              |  String  |          text          |
| value             |  String  |         empty          |
| validationMessage |  String  | This field is required |
| disabled          | Boolean  |         false          |
| required          | Boolean  |         false          |
| hideTypeToggle    | Boolean  |         false          |
| error             | Boolean  |         false          |
| onChange          | Function |        () => {}        |
| allowAutofill     | Boolean  |         false          |

Browser autofill is blocked by default with `autocomplete="blaze-field"`, because Chrome ignores `autocomplete="off"`. Set `allowAutofill` on login and password forms, or pass your own `autoComplete` value.
