---
name: not-ai-looking
description: Design or repair web pages so they do not look machine-made. Use it when building a landing page, website, dashboard or any HTML and CSS, when the user says a page looks generic, templated, "AI-made", cheap or like every other site, and before handing over a design. Includes an audit script that lists the usual tells with line numbers. Works for left-to-right and right-to-left pages.
---

# Not AI-looking

A page looks machine-made when its choices would fit any other company as well. The cure is not more decoration. It is a small number of decisions that belong to this subject, carried through calmly.

## Before any code, write four lines

1. **Who** opens this page, and what they came to do.
2. **One thing from their world**: a material, a tool, a place, a document, a habit. Not a mood word such as "modern".
3. **The one element** people will remember. Only one. Everything else stays quiet around it.
4. **What a competitor could not reuse.** If the answer is "nothing", go back to line 2.

Take colour and type from line 2. If the first palette that comes to mind is a purple gradient on dark, or cream with a serif and terracotta, it came from habit: choose again.

## Build

- **Type:** one or two families with a clear job each. Three or four sizes, far apart. Check the font in the page's own language.
- **Colour:** one ground, one ink, one accent, flat. The accent marks what can be clicked, or the one memorable element.
- **Layout:** let the content decide. Three things that differ in weight should not become three equal cards. Vary the width of sections, and leave some of them without boxes.
- **Pictures:** show the real thing. If there is no photo, draw something specific to the subject, or let the words be large. No icon for the sake of an icon.
- **Motion:** one meaningful movement, or none. Nothing loops forever.
- **Words:** say what it is, for whom, and what happens after the click. Real names, real numbers with a source. If a fact is missing, ask for it; never invent figures, clients or reviews.
- **Right to left:** use logical properties (`margin-inline`, `inset-inline`, `text-align: start`). Letter spacing breaks joined scripts: keep it at zero for Arabic.

## Audit

```bash
node scripts/audit.mjs page.html            # reads its <style> and local stylesheets too
```

It prints each tell with its line. A tell is a question, not a crime: keep it when you can say why this page needs it. Fix the rest by making a decision, not by swapping one effect for another.

Then look at the page at 375 px and at full width, and ask:

- Cover the logo. Could this be another company?
- Remove one effect. Is the page worse? If not, leave it out.
- Read only the headings. Do they say anything?

## Repairing an existing page

Keep the structure and the words the client approved. Work in this order, and stop as soon as it is enough:

1. Remove effects: glow, glass, gradient text, loops.
2. Settle the type: fewer sizes, more contrast between them.
3. Reduce the colours to ground, ink and accent.
4. Break one repeated grid into the layout its content needs.
5. Replace empty phrases with facts from the client.

Rebuild from nothing only when the user asks for it.
