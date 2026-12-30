# jsx-self-closing-comp

Disallow extra closing tags for components without children.

Components without children can be self-closed to avoid unnecessary extra closing tag.

## Rule Details

Examples of **incorrect** code for this rule:

::: incorrect

```jsx
/* eslint @stylistic/jsx-self-closing-comp: "error" */

var contentContainer = <div className="content"></div>;

var HelloJohn = <Hello name="John"></Hello>;

var HelloJohnCompound = <Hello.Compound name="John"></Hello.Compound>;
```

:::

Examples of **correct** code for this rule:

::: correct

```jsx
/* eslint @stylistic/jsx-self-closing-comp: "error" */

var intentionalSpace = <div>{' '}</div>;

var HelloJohn = <Hello name="John" />;

var HelloJohnCompound = <Hello.Compound name="John" />;

var Profile = <Hello name="John"><img src="picture.png" /></Hello>;

var ProfileCompound = <Hello.Compound name="John"><img src="picture.png" /></Hello.Compound>;

var HelloSpace = <Hello>{' '}</Hello>;
```

:::

## Options

The rule can take one argument to select types of tags, which should be self-closed when this is possible. By default custom components tags and html tags should be self-closed.

```js
...
"@stylistic/jsx-self-closing-comp": ["error", {
  "component": true,
  "html": true
}]
...
```

### `component`

When `true`, custom components tags should be self-closed.

Examples of **incorrect** code for this rule:

::: incorrect

```jsx
/* eslint @stylistic/jsx-self-closing-comp: ["error", { "component": true }] */

var contentContainer = <div className="content"></div>;

var HelloJohn = <Hello name="John"></Hello>;
```

:::

Examples of **correct** code for this rule:

::: correct

```jsx
/* eslint @stylistic/jsx-self-closing-comp: ["error", { "component": true }] */

var intentionalSpace = <div>{' '}</div>;

var HelloJohn = <Hello name="John" />;

var HelloJohnCompound = <Hello.Compound name="John" />;

var Profile = <Hello name="John"><img src="picture.png" /></Hello>;

var ProfileCompound = <Hello.Compound name="John"><img src="picture.png" /></Hello.Compound>;
```

:::

### `html`

- `true` (default): require empty DOM elements to self-close.
- `false`: ignore DOM elements.
- `"voidElements"`: require empty [HTML void elements](https://html.spec.whatwg.org/multipage/syntax.html#void-elements), such as `br` and `img`, to self-close. Other simple JSX tag names starting with a lowercase ASCII letter must have a closing tag, except `this`, which refers to a component.

This mode compares tag names as written; it does not resolve their namespaces. For example, `<x-card />` becomes `<x-card></x-card>`, and `<path />` inside an SVG becomes `<path></path>`. It does not expand member or namespaced names such as `<ui.Button />` or `<svg:path />`. The `component` option still controls components such as `<Hello />` and `<this />` in this mode.

If self-closing an element would discard a comment inside its closing tag, this mode reports it without an automatic fix.

Examples of **incorrect** code for this rule:

::: incorrect

```jsx
/* eslint @stylistic/jsx-self-closing-comp: ["error", { "html": true }] */

var contentContainer = <div className="content"></div>;
```

:::

Examples of **correct** code for this rule:

::: correct

```jsx
/* eslint @stylistic/jsx-self-closing-comp: ["error", { "html": true }] */

var contentContainer = <div className="content" />;

var contentContainer = <div className="content"><div /></div>;

var intentionalSpace = <div>{' '}</div>;
```

:::

Examples with `"voidElements"`:

::: incorrect

```jsx
/* eslint @stylistic/jsx-self-closing-comp: ["error", { "html": "voidElements" }] */

var icon = <i className="foo" />;
var lineBreak = <br></br>;
var greeting = <Hello></Hello>;
```

:::

::: correct

```jsx
/* eslint @stylistic/jsx-self-closing-comp: ["error", { "html": "voidElements" }] */

var icon = <i className="foo"></i>;
var lineBreak = <br />;
var greeting = <Hello />;
```

:::
