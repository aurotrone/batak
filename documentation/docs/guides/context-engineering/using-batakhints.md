---
title: Providing Hints to batak
sidebar_position: 1
sidebar_label: Using batakhints
---

import Tabs from '@theme/Tabs';
import TabItem from '@theme/TabItem';
import { Menu } from 'lucide-react';

`.batakhints` is a text file used to provide additional context about your project and improve the communication with batak. The use of `.batakhints` ensures that batak understands your requirements better and can execute tasks more effectively.

<details>
  <summary>batak Hints Video Walkthrough</summary>
  <iframe
  class="aspect-ratio"
  src="https://www.youtube.com/embed/kWXJC5p0608"
  title="batak Hints"
  frameBorder="0"
  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
  allowFullScreen
  ></iframe>
</details>

A good time to consider adding a `.batakhints` file is when you find yourself repeating prompts, or providing the same kind of instructions multiple times. It's also a great way to provide a lot of context which might be better suited in a file.

This guide will walk you through creating and using `.batakhints` files to streamline your workflow with custom instructions and context.

:::info Developer extension required
To make use of the hints file, you need to have the `Developer` extension [enabled](/docs/getting-started/using-extensions).
:::

## Creating Your Hints File

batak supports two types of hint files:
- **Global hints file** - These hints will apply to all your sessions with batak, regardless of directory. Global hints are stored in `~/.config/batak/.batakhints`.
- **Local hints files** -  These hints will only apply when working in a specific directory or directory hierarchy.

You can use both global and local hints at the same time. When both exist, batak will consider both your global preferences and project-specific requirements. If the instructions in your local hints file conflict with your global preferences, batak will prioritize the local hints.

:::tip Custom Context Files
You can use other agent rule files with batak by using the [`CONTEXT_FILE_NAMES` environment variable](#custom-context-files).
:::

<Tabs groupId="interface">
    <TabItem value="ui" label="batak Desktop" default>

    #### Global hints file
    1. Create a `.batakhints` file in `~/.config/batak`

    #### Local hints file

    1. Click the directory path at the bottom of the app and open the directory where you want to create the file
    2. Click the hamburger button <Menu className="inline" size={16} /> in the top-left to open the sidebar
    3. Click `Settings` in the sidebar
    4. Click `Chat`
    5. Scroll down to the `Project Hints (.batakhints)` section and click `Configure`
    6. Enter your local hints in the text area
    7. Click `Save`
    8. Restart your session so batak can read the updated `.batakhints`

    If a `.batakhints` file already exists in the given directory, you can edit your existing hints.

    </TabItem>
    <TabItem value="manual" label="Manual">
    
    - **Global hints file** - Create a `.batakhints` file in `~/.config/batak`.
    - **Local hints file** -  Create a `.batakhints` file at the root of your project and/or in any directory in the hierarchy.

    </TabItem>
</Tabs>

The `.batakhints` file can include any instructions or contextual details relevant to your projects.

## Setting Up Hints

The `.batakhints` file supports natural language. Write clear, specific instructions using direct language that batak can easily understand and follow. Include relevant context about your project and workflow preferences, and prioritize your most important guidelines first.

batak loads hints at the start of your session. As it accesses files in nested directories, it also loads the hint files for those directories. batak adds the hints loaded at session start to the system prompt for every request, and delivers each nested directory's hints once, with the result of the tool call that first touched that directory. Because `.batakhints` content uses tokens, keeping it concise can reduce cost and improve performance.

### Example Global `.batakhints` File

```
Always use TypeScript for new Next.js projects.

@coding-standards.md  # Contains our coding standards
docs/contributing.md  # Contains our pull request process

Follow the [Google Style Guide](https://google.github.io/styleguide/pyguide.html) for Python code.

Run unit tests before committing any changes.

Prefer functional programming patterns where applicable.
```

### Example Local `.batakhints` File

```
This is a simple example JavaScript web application that uses the Express.js framework. View [Express documentation](https://expressjs.com/) for extended guidance.

Go through the @README.md for information on how to build and test it as needed.

Make sure to confirm all changes with me before applying.

Run tests with `npm run test` ideally after each change.
```

These examples show two ways to reference other files:
- **`@` syntax**: Automatically includes the file content in batak's immediate context
- **Plain reference**: Points batak to files to review when needed (use for optional or very large files)

### Nested `.batakhints` Files

batak supports hierarchical local hints in git repositories. When your session starts, batak loads the configured context files from your working directory up to the repository root. As batak reads or modifies files in nested subdirectories, it can also discover and load additional hint files from those directories automatically.

This is especially useful in monorepos or large projects where different parts of the codebase have different conventions.

By default, batak looks for both `AGENTS.md` and `.batakhints` at each level. If you're using [custom context files](#custom-context-files), batak applies the same nested loading behavior to those filenames too.

As a best practice, `.batakhints` at each level should only include hints relevant to that scope:
- **Root level**: Include project-wide standards, build processes, and general guidelines
- **Module/feature level**: Add specific requirements for that area of the codebase
- **Directory level**: Include very specific context like local testing procedures or component patterns

**Example Project Structure:**
```sh
my-project/
├── .git/
├── .batakhints              # Project-wide hints
├── frontend/
│   ├── .batakhints          # Frontend-specific hints
│   └── components/
│       ├── .batakhints      # Component-specific hints
│       └── Button.tsx
└── backend/
    ├── .batakhints          # Backend-specific hints
    └── api/
        └── routes.py
```

If you start batak in `my-project/`, the root-level hints are loaded immediately. Later, when batak accesses files under `frontend/components/`, it loads the nested hints for that path and combines them in the following order:
1. <details>
     <summary>`my-project/.batakhints` (project root)</summary>
        ```
        This is a React + TypeScript project using Vite.

        @README.md                    # Project overview and setup instructions
        @docs/development-setup.md    # Development environment configuration

        Always run tests before committing: `npm test`
        Use conventional commits for all changes.
        ```
   </details>
2. <details>
     <summary>`frontend/.batakhints`</summary>
        ```
        This frontend uses React 18 with TypeScript and Tailwind CSS.

        @package.json                      # Dependencies and scripts
        @docs/frontend-architecture.md     # Frontend structure and patterns

        ## Development Standards
        - Use functional components with hooks (no class components)
        - Implement proper TypeScript interfaces for all props
        - Follow the component structure: /components/ComponentName/index.tsx
        - Use Tailwind classes instead of custom CSS when possible

        ## Testing Requirements  
        - Write unit tests for all components using React Testing Library
        - Test files should be co-located: ComponentName.test.tsx
        - Run `npm run test:frontend` before committing changes

        ## State Management
        - Use React Query for server state
        - Use Zustand for client state management
        - Avoid prop drilling - lift state appropriately

        Always confirm UI changes with design team before implementation.
        ```
   </details>
3. <details>
     <summary>`frontend/components/.batakhints` (current directory)</summary>
        ```
        Components in this directory use our design system.

        @docs/component-api.md    # Component interface standards and examples

        All components must:
        - Export a default component
        - Include TypeScript props interface
        - Have corresponding .test.tsx file
        - Follow naming convention: PascalCase
        ```
   </details>

:::note
After nested hints are loaded for a directory, they remain active for the rest of the session. If you update a hint file and want batak to pick up the new content reliably, restart the session.
:::

## Common Use Cases
Here are some ways people have used hints to provide additional context to batak:

- **Decision-Making**: Specify if batak should autonomously make changes or confirm actions with you first.

- **Validation Routines**: Provide test cases or validation methods that batak should perform to ensure changes meet project specifications.

- **Feedback Loop**: Include steps that allow batak to receive feedback and iteratively improve its suggestions.

- **Point to more detailed documentation**: Indicate important files like `README.md`, `docs/setup-guide.md`, or others that batak should consult for detailed explanations.

- **Organize with @-mentions**: For frequently-needed documentation, use `@filename.md` or `@relative/path/testing.md` to automatically include file content in your current context instead of just referencing it. This ensures batak has immediate access to important information. 
Include core documentation (like API schemas or coding standards) with @-mentions for immediate context, but use plain references (without `@`) for optional or very large files.

Like prompts, this is not an extensive list to shape your `.batakhints` file. You can include as much context as you need.

## Best Practices

- **Keep files updated**: Regularly update the `.batakhints` files to reflect any changes in project protocols or priorities.
- **Be concise**: Make sure the content is straightforward and to the point, ensuring batak can quickly parse and act on the information.
- **Start small**: Create a small set of clear, specific hints and gradually expand them based on your needs. This makes it easier to understand how batak interprets and applies your instructions.
- **Reference other files**: Point batak to relevant files like /docs/style.md or /scripts/validation.js to reduce repetition and keep instructions lightweight.

## Custom Context Files

batak looks for `AGENTS.md` then `.batakhints` files by default, but you can configure a different filename or multiple context files using the `CONTEXT_FILE_NAMES` environment variable. This is useful for:

- **Tool compatibility**: Use conventions from other AI tools (e.g. `CLAUDE.md`)
- **Organization**: Separate frequently-used rules into multiple files that load automatically
- **Project conventions**: Use context files from your project's established toolchain (`.cursorrules`)

Here's how it works:
1. batak looks for each configured filename in both global (`~/.config/batak/`) and local project locations
2. At session start, batak loads matching files from your working directory hierarchy
3. During the session, batak can load additional matching files when it accesses nested subdirectories
4. All found files are loaded and combined into the context

### Configuration

Set the `CONTEXT_FILE_NAMES` environment variable to a JSON array of filenames. The default is `["AGENTS.md", ".batakhints"]`.

```bash
# Single custom file
export CONTEXT_FILE_NAMES='["AGENTS.md"]'

# Project toolchain files
export CONTEXT_FILE_NAMES='[".cursorrules", "AGENTS.md"]'

# Multiple files
export CONTEXT_FILE_NAMES='["CLAUDE.md", ".batakhints", "project_rules.txt"]'
```
