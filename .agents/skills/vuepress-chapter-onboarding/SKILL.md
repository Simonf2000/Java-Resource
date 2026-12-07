---
name: vuepress-chapter-onboarding
description: Safely add, migrate, register, and troubleshoot Markdown chapters in this VuePress 1.x and vuepress-theme-reco documentation repository. Use when creating or moving chapters under docs/, managing local image assets, updating docs/.vuepress/config.js sidebar entries, fixing Markdown rendering or Vue template conflicts, or diagnosing VuePress build failures.
---

# VuePress Chapter Onboarding & Troubleshooting

## 1. Purpose

Provide a reliable and repeatable workflow for adding, migrating, registering, and troubleshooting Markdown chapters in this repository.

The primary goals are:

- Preserve existing documentation content and project conventions.
- Ensure all local image assets resolve correctly.
- Prevent Markdown parsing and Vue template compilation problems.
- Keep sidebar configuration consistent with the actual documentation structure.
- Verify changes through targeted checks and production builds.
- Minimize unnecessary file modifications and avoid breaking existing chapters.

Follow this workflow whenever adding, relocating, or fixing a Markdown chapter under `docs/`.

## 2. Repository Conventions

This repository uses:

- VuePress 1.x.
- vuepress-theme-reco.
- Documentation root: `docs/`.
- Sidebar configuration: `docs/.vuepress/config.js`.

Existing image directory conventions vary by section:

- `image/` in `BackendEngineering`.
- `images/` in `JavaEE`.
- `*.assets/` in `MySQL`.

These are known examples, not universal rules.

Before making changes:

1. Inspect the target section directory.
2. Read representative Markdown files.
3. Identify its existing image directory convention.
4. Inspect the current sidebar structure.
5. Check the actual installed VuePress and Markdown parser versions.

Never impose a new directory convention when the target section already has an established one.

## 3. Initial Inspection and Safety

Before editing any files:

1. Confirm the repository root.
2. Inspect existing instructions, including `AGENTS.md`, `GEMINI.md`, and `README.md` when present.
3. Run:

   ```bash
   git status --short
   ```

4. Identify uncommitted changes and preserve existing user modifications.
5. Inspect the source chapter and destination section.
6. Inspect relevant image references and sidebar entries.
7. Identify available project scripts and dependencies.

Important rules:

- Never overwrite existing user changes.
- Never assume a clean Git working tree.
- Do not install additional dependencies unless necessary.
- Do not rewrite unrelated configuration or documentation files.
- If an operation may destroy existing data, explain the impact and obtain confirmation.

## 4. Classify the Requested Operation

Determine which workflow applies before editing.

### 4.1 New Chapter

When creating a new chapter:

1. Confirm the destination section.
2. Follow its existing filename and directory conventions.
3. Create the Markdown file.
4. Create or reuse the appropriate image directory only when necessary.
5. Validate all local image references.
6. Check Markdown and Vue template compatibility.
7. Register the chapter in the sidebar.
8. Run the relevant validation and production build.

### 4.2 Chapter Migration

When moving an existing chapter:

1. Identify the source and destination Markdown paths.
2. Inspect all local image references in the source chapter.
3. Search the repository for other references to the source images.
4. Check filename collisions in the destination image directory.
5. Determine whether assets should be moved, copied, reused, or left in place.
6. Update image paths when their resolved locations change.
7. Update sidebar registration.
8. Verify the destination chapter.
9. Remove the obsolete source Markdown file only after confirming the migration is complete and the user has authorized the operation.

Never move shared image assets without checking their other references.

Do not leave an obsolete Markdown copy containing broken local asset references.

### 4.3 Troubleshooting

Identify the actual failure category before modifying files:

- Missing image assets.
- Incorrect relative image paths.
- Unexpected Markdown code blocks.
- HTML or Vue template conflicts.
- Incorrect sidebar registration.
- VuePress build failures.
- Incorrect generated page paths.

Fix the underlying cause rather than applying broad formatting changes.

## 5. Image Asset Validation

Inspect all local image references, including:

- Markdown images: `![alt](path)`
- HTML images: `<img src="path">`

For each image reference:

1. Distinguish local paths from external `http://` and `https://` URLs.
2. Resolve local relative paths against the Markdown file's directory.
3. Verify that the referenced file exists.
4. Check filename capitalization and extensions.
5. Inspect whether the image is referenced by other Markdown files.
6. Verify that its destination path remains valid after migration.

### Important Repository-Specific Rules

- VuePress builds may fail because of broken image references even when the corresponding Markdown file is not registered in the sidebar.
- Do not assume unregistered Markdown files are excluded from compilation.
- Do not leave obsolete Markdown copies containing broken image references.
- Do not rename images unnecessarily.
- Do not overwrite existing assets with the same filename.
- Inspect potential filename collisions before resolving them.

When moving a chapter, search the entire relevant repository scope rather than checking only the source directory.

Prefer preserving shared assets and updating references over unnecessary duplication.

## 6. Markdown Formatting Validation

Inspect Markdown outside fenced code blocks and inline code spans.

### 6.1 Unintended Indented Code Blocks

A known problem in this repository:

Four or more leading spaces outside valid list-item continuation can cause Markdown to interpret normal content as an indented code block.

Symptoms include:

- Text appearing gray.
- Images not rendering normally.
- Lists or paragraphs unexpectedly becoming code blocks.

Check:

1. Paragraph indentation.
2. Image indentation.
3. Nested list indentation.
4. Blank lines between list items.
5. Whether indentation is required by the surrounding list structure.

Do not blindly remove all leading spaces.

Preserve valid nested-list continuation indentation.

When practical, use the installed `@vuepress/markdown` parser or its supported API to inspect Markdown tokens and identify unexpected `code_block` tokens.

Do not assume a parser API without checking the installed version.

If automated inspection is unavailable, perform targeted manual inspection.

### 6.2 HTML and Vue Template Conflicts

Inspect literal angle-bracket expressions outside fenced code blocks and inline code spans.

Examples:

- `<clinit>`
- `<Employee>`
- Generic type expressions.
- Other programming-language examples.

Determine whether each expression is:

- An actual HTML element.
- A literal textual expression.
- A programming-language example.
- A valid Vue template expression.

For literal angle-bracket text, use appropriate Markdown escaping, for example:

```markdown
\<clinit\>
\<Employee\>
```

Also inspect raw Vue interpolation expressions:

```text
{{ expression }}
```

Do not blindly escape valid HTML elements or legitimate Vue syntax.

Preserve code examples inside fenced code blocks and inline backticks.

When `vue-template-compiler` is installed, use it to validate relevant HTML or Vue template fragments where appropriate.

For example:

```js
const result = compile('<div>' + html + '</div>');

if (result.errors.length > 0) {
  console.error(result.errors);
}
```

Important:

- Do not pass an entire raw Markdown document directly into the Vue template compiler and treat the result as authoritative.
- Distinguish Markdown parsing errors from Vue template compilation errors.
- Do not install extra dependencies solely for optional validation.

## 7. Sidebar Registration

The sidebar configuration is located at:

`docs/.vuepress/config.js`

Find the matching section under:

`themeConfig.sidebar`

Before modifying it:

1. Inspect the existing sidebar structure.
2. Identify the correct parent section.
3. Check for duplicate chapter entries.
4. Follow the existing title and path conventions.
5. Preserve the ordering of existing chapters.

Example:

```js
{
  title: "MyBatis持久层框架",
  path: "/BackendEngineering/四、MyBatis持久层框架.md"
}
```

Verify:

- The Markdown filename matches the actual file.
- The section path is correct.
- The entry is added to the correct `children` array.
- No duplicate entry is introduced.
- Existing navigation entries remain unchanged.

Never replace the entire sidebar configuration for a single chapter addition.

## 8. Incremental Validation

Perform validation in stages to avoid unnecessary repeated builds.

### Stage 1: File and Asset Validation

- Confirm the target Markdown file exists.
- Check all local image references.
- Confirm shared assets are preserved.
- Check destination filename collisions.
- Confirm obsolete source files are handled correctly.

### Stage 2: Markdown Validation

- Inspect suspicious indentation.
- Check unexpected code blocks.
- Inspect literal angle brackets.
- Check Vue interpolation conflicts.
- Confirm images and lists use the intended Markdown structure.

### Stage 3: Configuration Validation

- Confirm the sidebar entry is correct.
- Check for duplicate paths.
- Validate JavaScript syntax using available project tools.

### Stage 4: Production Build

Run:

```bash
npx vuepress build docs
```

Confirm:

1. The command exits with code `0`.
2. Static files are generated under `docs/.vuepress/dist`.
3. The target page is generated at the expected route.
4. Relevant image assets are included in the generated output.

Example expected output:

```text
docs/.vuepress/dist/
└── BackendEngineering/
    └── 四、MyBatis持久层框架.html
```

This is an example only. Confirm the actual generated route rather than assuming every page uses the same output structure.

Do not claim successful verification unless the build actually passed.

## 9. Build Failure Diagnosis

If the production build fails:

1. Locate the first relevant error in the build output.
2. Identify the responsible Markdown file, image asset, or configuration.
3. Determine whether the failure is related to the current changes or an existing repository issue.
4. Trace the actual cause.
5. Apply the smallest necessary correction.
6. Run the relevant targeted validation again.
7. Re-run the production build when necessary.

Avoid:

- Blindly rerunning failed builds.
- Making unrelated changes to resolve a local issue.
- Rewriting entire Markdown documents.
- Hiding build errors without understanding their causes.

### Common Error Reference

| Symptom | Possible Cause | Investigation |
|---|---|---|
| `Module not found` | Missing local image | Resolve relative image paths |
| Gray Markdown text | Unintended indented code block | Inspect leading spaces |
| Image not displayed | Invalid path or Markdown parsing | Inspect image reference and parsed tokens |
| Vue template error | Literal HTML or interpolation conflict | Inspect angle brackets and `{{...}}` |
| Sidebar page missing | Incorrect registration path | Inspect sidebar configuration |
| Build fails in another chapter | Existing broken Markdown or image asset | Locate the first relevant build error |

Treat these as diagnostic hints, not guaranteed causes.

## 10. Modification Boundaries

Always:

- Make the smallest necessary changes.
- Preserve original technical explanations and programming examples.
- Follow the target section's existing conventions.
- Preserve shared image assets.
- Reuse existing configuration patterns.
- Keep unrelated files unchanged.
- Report all modified, created, moved, and deleted files.

Ask for confirmation before:

- Deleting Markdown files or potentially shared image assets.
- Overwriting conflicting files.
- Performing large-scale Markdown formatting.
- Reorganizing entire documentation sections.
- Changing global VuePress configuration.
- Installing dependencies or performing other potentially disruptive project-wide changes.

Never:

- Delete shared assets without checking their references.
- Rewrite unrelated chapters.
- Replace existing sidebar configuration wholesale.
- Escape every angle-bracket expression indiscriminately.
- Claim tests or builds passed without running them.

## 11. Completion Report

After finishing the task, provide a concise report.

### A. Operation Summary

- New chapter, migration, or troubleshooting.
- Source and destination paths.

### B. Files Changed

List each created, modified, moved, or deleted file.

### C. Asset Validation

- Number of local image references checked.
- Missing assets, if any.
- Shared assets preserved.
- Filename conflicts resolved.

### D. Markdown and Configuration

- Indentation issues found and fixed.
- HTML/Vue conflicts found and fixed.
- Sidebar registration result.

### E. Build Verification

- Command executed.
- Exit status.
- Generated page path.
- Remaining warnings or errors.

### F. Outstanding Issues

Clearly identify anything that could not be verified.

Never report unperformed checks as completed.

## 12. Default Execution Workflow

For normal chapter addition or migration:

1. Inspect project instructions, repository conventions, and Git status.
2. Classify the requested operation.
3. Identify source, destination, and related assets.
4. Validate image paths and shared asset references.
5. Inspect Markdown formatting and Vue template compatibility.
6. Apply the smallest necessary changes.
7. Register the chapter in the sidebar.
8. Perform targeted validation.
9. Run the production build when appropriate.
10. Report results and outstanding issues.

For large migrations, divide the work into independently verifiable stages.

For small changes, avoid unnecessary planning and excessive explanations.

Do not perform unrelated cleanup or refactoring.

The objective is not merely to make a chapter appear in the sidebar. It is to ensure the documentation repository remains consistent, buildable, and maintainable.
