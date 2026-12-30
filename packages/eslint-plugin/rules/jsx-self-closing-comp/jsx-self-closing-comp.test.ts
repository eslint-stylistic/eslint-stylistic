import type { MessageIds, RuleOptions } from './types'
import { run } from '#test'
import { invalids, valids } from '#test/parsers-jsx'
import rule from './jsx-self-closing-comp'

run<RuleOptions, MessageIds>({
  name: 'self-closing-comp',
  rule,
  lang: 'js',
  parserOptions: {
    ecmaFeatures: {
      jsx: true,
    },
  },

  valid: valids<RuleOptions>(
    {
      code: '<ui.Button></ui.Button>',
      options: [
        { html: 'voidElements', component: false },
      ],
    },
    {
      code: '<svg:path></svg:path>',
      options: [
        { html: 'voidElements', component: false },
      ],
    },
    {
      code: '<svg:path></svg:path>',
      options: [
        { html: 'voidElements', component: true },
      ],
    },
    {
      code: '<this />',
      options: [
        { html: 'voidElements' },
      ],
    },
    {
      code: '<this />',
      options: [
        { html: 'voidElements', component: false },
      ],
    },
    {
      code: '<this></this>',
      options: [
        { html: 'voidElements', component: false },
      ],
    },
    {
      code: '<this></this>',
      options: [
        { html: false, component: true },
      ],
    },
    {
      code: '<this />',
    },
    {
      code: '<div><div> </div><div>{x}</div><div>\n</div><div><br /></div></div>',
      options: [
        { html: 'voidElements' },
      ],
    },
    {
      code: '<div><Hello.Item /><ui.Button /><svg:path /></div>',
      options: [
        { html: 'voidElements' },
      ],
    },
    {
      code: '<Hello>\n&#x2003;\n</Hello>',
      options: [
        { html: 'voidElements' },
      ],
    },
    {
      code: '<div><i></i><br /><img src="picture.png" /><Hello /></div>',
      options: [
        { html: 'voidElements' },
      ],
    },
    {
      code: '<Hello><Hello.Item></Hello.Item><span></span></Hello>',
      options: [
        { html: 'voidElements', component: false },
      ],
    },
    {
      code: '<div><i /><br></br></div>',
      options: [
        { html: false },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John" />;',
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John" />;',
    },
    {
      code: 'var Profile = <Hello name="John"><img src="picture.png" /></Hello>;',
    },
    {
      code: 'var Profile = <Hello.Compound name="John"><img src="picture.png" /></Hello.Compound>;',
    },
    {
      code: `
        <Hello>
          <Hello name="John" />
        </Hello>
      `,
    },
    {
      code: `
        <Hello.Compound>
          <Hello.Compound name="John" />
        </Hello.Compound>
      `,
    },
    {
      code: 'var HelloJohn = <Hello name="John"> </Hello>;',
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John"> </Hello.Compound>;',
    },
    {
      code: 'var HelloJohn = <Hello name="John">        </Hello>;',
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John">        </Hello.Compound>;',
    },
    {
      code: 'var HelloJohn = <div>&nbsp;</div>;',
    },
    {
      code: 'var HelloJohn = <div>{\' \'}</div>;',
    },
    {
      code: 'var HelloJohn = <Hello name="John">&nbsp;</Hello>;',
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John">&nbsp;</Hello.Compound>;',
    },
    {
      code: 'var HelloJohn = <Hello name="John" />;',
      options: [],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John" />;',
      options: [],
    },
    {
      code: 'var Profile = <Hello name="John"><img src="picture.png" /></Hello>;',
      options: [],
    },
    {
      code: 'var Profile = <Hello.Compound name="John"><img src="picture.png" /></Hello.Compound>;',
      options: [],
    },
    {
      code: `
        <Hello>
          <Hello name="John" />
        </Hello>
      `,
      options: [],
    },
    {
      code: `
        <Hello.Compound>
          <Hello.Compound name="John" />
        </Hello.Compound>
      `,
      options: [],
    },
    {
      code: 'var HelloJohn = <div> </div>;',
      options: [],
    },
    {
      code: 'var HelloJohn = <div>        </div>;',
      options: [],
    },
    {
      code: 'var HelloJohn = <div>&nbsp;</div>;',
      options: [],
    },
    {
      code: 'var HelloJohn = <div>{\' \'}</div>;',
      options: [],
    },
    {
      code: 'var HelloJohn = <Hello name="John">&nbsp;</Hello>;',
      options: [],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John">&nbsp;</Hello.Compound>;',
      options: [],
    },
    {
      code: 'var HelloJohn = <Hello name="John"></Hello>;',
      options: [
        { component: false },
      ],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John"></Hello.Compound>;',
      options: [
        { component: false },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John">\n</Hello>;',
      options: [
        { component: false },
      ],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John">\n</Hello.Compound>;',
      options: [
        { component: false },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John"> </Hello>;',
      options: [
        { component: false },
      ],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John"> </Hello.Compound>;',
      options: [
        { component: false },
      ],
    },
    {
      code: 'var contentContainer = <div className="content" />;',
      options: [
        { html: true },
      ],
    },
    {
      code: 'var contentContainer = <div className="content"><img src="picture.png" /></div>;',
      options: [
        { html: true },
      ],
    },
    {
      code: `
        <div>
          <div className="content" />
        </div>
      `,
      options: [
        { html: true },
      ],
    },
  ),

  invalid: invalids<RuleOptions, MessageIds>(
    {
      code: '<ui.Button></ui.Button>',
      output: '<ui.Button />',
      options: [
        { html: 'voidElements', component: true },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: '<this></this>',
      output: '<this />',
      options: [
        { html: 'voidElements', component: true },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: '<this></this>',
      output: '<this />',
      options: [
        { html: true, component: false },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: '<i\n  /\n>',
      output: '<i\n\n></i>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<i /  \n  >',
      output: '<i\n  ></i>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<i / >',
      output: '<i></i>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<i / /* keep */ >',
      output: '<i /* keep */ ></i>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<br></br /* keep */>',
      output: null,
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: '<x-card />',
      output: '<x-card></x-card>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<svg><path /></svg>',
      output: '<svg><path></path></svg>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<i className="foo" />',
      output: '<i className="foo"></i>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<div/>',
      output: '<div></div>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<span /* keep */ />',
      output: '<span /* keep */></span>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<div\n  {...props}\n/>',
      output: '<div\n  {...props}\n></div>',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'missingClosingTag' },
      ],
    },
    {
      code: '<br></br>',
      output: '<br />',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: '<Hello></Hello>',
      output: '<Hello />',
      options: [
        { html: 'voidElements' },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var contentContainer = <div className="content"></div>;',
      output: 'var contentContainer = <div className="content" />;',
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var contentContainer = <div className="content"></div>;',
      output: 'var contentContainer = <div className="content" />;',
      options: [],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John"></Hello>;',
      output: 'var HelloJohn = <Hello name="John" />;',
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var CompoundHelloJohn = <Hello.Compound name="John"></Hello.Compound>;',
      output: 'var CompoundHelloJohn = <Hello.Compound name="John" />;',
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John">\n</Hello>;',
      output: 'var HelloJohn = <Hello name="John" />;',
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John">\n</Hello.Compound>;',
      output: 'var HelloJohn = <Hello.Compound name="John" />;',
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John"></Hello>;',
      output: 'var HelloJohn = <Hello name="John" />;',
      options: [],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John"></Hello.Compound>;',
      output: 'var HelloJohn = <Hello.Compound name="John" />;',
      options: [],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello name="John">\n</Hello>;',
      output: 'var HelloJohn = <Hello name="John" />;',
      options: [],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var HelloJohn = <Hello.Compound name="John">\n</Hello.Compound>;',
      output: 'var HelloJohn = <Hello.Compound name="John" />;',
      options: [],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var contentContainer = <div className="content"></div>;',
      output: 'var contentContainer = <div className="content" />;',
      options: [
        { html: true },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
    {
      code: 'var contentContainer = <div className="content">\n</div>;',
      output: 'var contentContainer = <div className="content" />;',
      options: [
        { html: true },
      ],
      errors: [
        { messageId: 'notSelfClosing' },
      ],
    },
  ),
})
