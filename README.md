# not-ai-looking

[![test](https://github.com/mustashar-dz/not-ai-looking/actions/workflows/test.yml/badge.svg)](https://github.com/mustashar-dz/not-ai-looking/actions/workflows/test.yml)

A Claude skill and an audit script for web pages that should not look machine-made.

![A generic purple page is marked, then replaced by a calm page about bicycles](preview.webp)

The skill makes Claude decide what belongs to this subject before it writes any CSS. The script then reads the page and lists the usual tells, with line numbers.

```
$ node audit.mjs page.html
page.html: 3 tells

  strong Gradient text  [gradient-text]
         Set the words in one solid colour and let size carry the weight.
         page.html:10  .title
  strong Emoji used as icons  [emoji-icons]
         Remove them, or draw one picture that belongs to the subject.
         page.html:20  🚀
  medium Phrases that fit any company  [stock-phrases]
         Say what you do, for whom, and what happens next.
         page.html:17  Unlock your
```

## Install

In Claude Code:

```
/plugin install not-ai-looking --marketplace mustashar-dz/not-ai-looking
```

Without Claude, with Node 18 or later:

```bash
npx github:mustashar-dz/not-ai-looking page.html
```

It reads the page, its `<style>` blocks and the local stylesheets it links. `--json` gives the list as data. The exit code is 1 when there is a strong tell.

## What it looks for

| Level | Tells |
|---|---|
| Strong | Gradient text, coloured glow, purple to blue gradients, emoji as icons, grid-line backgrounds, placeholder text, letter spacing on Arabic |
| Medium | 01/02/03 labels, glass panels, striped cards, endless animations, identical cards, stock phrases in English and Arabic, rows of big numbers, dead links |
| Light | Small capitals above every heading, everything rising on hover, everything very round |

## What it does not do

- It does not judge beauty, and it cannot tell who made a page. People use these patterns too.
- It reads files, not a running app. For React or Tailwind, give it the built HTML and CSS.
- A tell can be the right choice. Keep it when you can say why.

The Arabic pages in [rtl-landing-kit](https://github.com/mustashar-dz/rtl-landing-kit) were made with these rules.

<div dir="rtl">

## بالعربية

مهارة لـ Claude وأداة فحص لصفحات الويب. تطلب المهارة قرارات تخص صاحب الموقع قبل كتابة التصميم، ثم تعرض الأداة العلامات التي تجعل الصفحة تبدو جاهزة أو مصنوعة آليًا، مع رقم السطر واقتراح للإصلاح. تعمل مع الصفحات العربية أيضًا.

</div>

## License

MIT. Made by [Mustashar](https://mustashar.org), Algiers.
