AIO Experience Intelligence is a knowledge and skill package for design work. It contributes no executable capabilities, tools, file handlers or resources — and declares no host permissions — yet it is one of the most broadly useful plugins in the ecosystem because it shapes how a model approaches any interface task.

## Package summary

- **Plugin id:** `aio.experience-intelligence`
- **Repository:** `aio-mcp/experience-intelligence`
- **Kind:** knowledge and skill package
- **Skills:** 28 independently loadable skills
- **Categories:** 13 (`design` plus twelve focused child categories)
- **Permissions:** none
- **Entry class:** `AioMcp.Plugins.ExperienceIntelligence.ExperienceIntelligencePlugin`

## What it teaches

Experience Intelligence makes human-centred design a default part of engineering. Instead of jumping from a vague prompt to styling, the model is guided to identify the platform, audience and tasks; load the relevant design disciplines; consult authoritative standards; and validate the result against usability and accessibility.

Its skills cover:

- **Foundations and visual design** — design process, typography, layout, colour, hierarchy and iconography.
- **Web, desktop, mobile and game interfaces** — platform conventions and responsive/adaptive behaviour.
- **Interaction and accessibility** — keyboard interaction, WCAG and WAI-ARIA, semantic HTML, motion and internationalisation.
- **Content and structure** — information architecture, content design and microcopy.
- **Data and trust** — data-heavy interfaces, data visualisation, trust and consent.
- **Validation and patterns** — design validation, reusable patterns and anti-patterns.

The package also bundles reference documents and design pattern/anti-pattern catalogues used by the skills.

## Why it has no capabilities

Experience Intelligence is intentionally pure guidance. Executing design changes, editing code or inspecting files is the job of Code Intelligence and other plugins. Keeping knowledge separate means the package can be installed anywhere, has no permission surface beyond being loaded, and does not compete with executable tools.

When a task involves designing or changing an interface, AIO-MCP loads the relevant design skills on demand. The model then applies them alongside the project's own framework conventions and code tools.

## Installing

Because the package contributes skills but declares no permissions, the generated install command uses `--trust` but not `--grant`:

```bash
aio-mcp install github:aio-mcp/experience-intelligence@<commit> --trust
```

Review the skill content before trusting it. Without `--trust`, skill instructions are returned with an untrusted-content warning.

## Using it well

1. Describe the audience, platform and task constraints rather than only the visual style.
2. Let the model load only the relevant design skills for the current stage.
3. Combine it with Code Intelligence and VCS Intelligence when the work reaches implementation and review.
4. Validate accessibility, responsive behaviour and content hierarchy before shipping.

## Authoritative links

- [Source repository](https://github.com/aio-mcp/experience-intelligence)
- [Plugin page in this catalogue](/plugins/experience-intelligence)
