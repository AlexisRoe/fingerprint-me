# Code structure

Code is organized **by domain** (the concept it serves), then **by kind** inside each domain. Every file name says what is inside. `src/test/code-conventions.test.ts` enforces this ([ADR 0002](../adr/0002-code-structure-and-documentation.md)). What each domain does is in the [architecture](../architecture.md#folders).

```
src/
  app/                          entry, app.component.tsx (composition root), config/*.config.ts, types/
  <domain>/                     such as home/ or settings/
    home.view.tsx               screen at the domain root (+ .view.test.tsx)
    components/<name>/          <name>.component.tsx (+ .component.test.tsx)
    hooks/                      use-<name>.hook.ts: all UI state, orchestration and data access
    services/                   <name>.service.ts: business rules, pure and free of React
    store/                      <name>.store.ts (zustand) and <name>-store.context.ts
    types/ constants/ schema/ utils/ errors/ fixtures/ clients/ workers/   one kind per folder
    <name>.integration.test.ts  tests across modules
  shared/                       components/, hooks/, store/, types/, utils/, constants/
edge/                           the Cloudflare Worker, same rules, alias `@edge/*`
```

Types shared by the app and the Worker are in `src/shared/types/api.types.ts`.

## Where things go

- **Views and components only render.** They never import `*.service`, `*.store`, `*.context`, `*.schema`, `*.client` or `*.worker` modules. What they show and do comes from a hook. State that only the interface has, such as an open menu, may stay in the component.
- **Business rules are in pure services,** which hooks call.
- **Dependencies point inward:** view or component, hook, service, store. Domains use each other only through exported functions and types. `shared/` never imports a domain.
- **Types** are in their domain's `types/*.types.ts`. Only a component's `Props` and a hook's `Use<Hook>Return` stay in their file.
- **No magic values.** They go to `<domain>/constants/`, `shared/constants/`, or `app/config/*.config.ts` for settings.
- **Create a folder only when it has files.** A test sits next to the file it tests.

## Names and TypeScript

- Files: lower case with hyphens, plus the suffix of their kind. Hooks are `use-<something>.hook.ts`.
- Components and types `PascalCase`, functions `camelCase`, constants `SCREAMING_SNAKE_CASE`.
- Import directly with the `@/*` alias. No `index.ts` that only exports others.
- No `any`, no enums: use `as const` objects and unions. Use `import type` for types.

## Interface

The design comes from `minerva-ui-lib` ([ADR 0013](../adr/0013-minerva-ui-lib-design.md), [ADR 0017](../adr/0017-black-and-white-design-with-a-dark-mode.md)). Read `node_modules/minerva-ui-lib/docs/agents.md` first; its documents come with the package.

- **Use the library's component** for everything it offers, imported from its own path (`minerva-ui-lib/components/button`). Icons come only from `minerva-ui-lib/icons`. If something is missing, propose it there instead of building a workaround.
- **Tailwind classes are for layout:** grid, flex, spacing, width. `className` on a library component never changes its colours, shadows or focus style.
- **Never write a colour, font or font size.** Use token classes such as `bg-card`, `text-muted-foreground`, `text-label` or `border-border`.
- **No colour for a verdict, with one exception:** "Mismatch" is amber, because it asks people to look closer. Never red, which would call a hint a proof, and never green, which could sound like "you are safe". Words and icons carry the meaning. One primary button per view, and one in the footer.
- **Check both grounds.** The page follows the system between light and dark. Colours that are measurement input stay on the light one.
- **Own CSS only where classes cannot do it.** Today that is the animation of `fingerprint-drawing`: one `<name>.component.css`, imported by its component, with BEM classes that start with `fpm-` and values from the library's variables.
- **Join conditional classes with `cx`** from `shared/utils`, never with `.filter(Boolean).join(" ")`.
- **Texts** come from `src/i18n/locales/`, also those in `aria-label` ([translations](../../README.md#translations)).
