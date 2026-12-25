# Branches, commits and titles

One pattern for all three, after [Conventional Commits](https://www.conventionalcommits.org/en/v1.0.0/). The type tells people, and the release check, what kind of change it is.

| Where | Pattern | Example |
| --- | --- | --- |
| Branch | `type/short-topic` | `feat/menu-on-phones` |
| Commit | `type(scope): what changes` | `feat(layout): add a menu on phones` |
| Pull request title | the same as a commit | `feat(layout): add a menu on phones` |

Pull requests are squashed, so **the title becomes the commit on `main`**. If the pull request has only one commit, GitHub suggests that commit's title. CI checks both, and a git hook checks each commit.

Commit often: each commit is one step that works and could be undone alone.

## Types

| Type | For | [Version](../releases/README.md#which-version), if the app changes |
| --- | --- | --- |
| `feat` | Something new for visitors | minor |
| `fix` | Something that was wrong | patch |
| `perf` | Faster or smaller, with the same behaviour | patch |
| `refactor` | Other code, same behaviour | patch |
| `build` | Dependencies, bundling | patch |
| `ci`, `chore` | Workflows, everything around the code | usually none |
| `docs`, `test`, `style` | Documents and comments, tests, formatting | none |
| `revert` | Takes back an earlier commit | depends on what it takes back |

A **breaking change** gets a `!`, such as `build!: require Node.js 28`, and a sentence on what people who run their own copy have to do. It is a major version.

## Writing them

- **Scope** is the part that changes, in lower case: a domain (`home`, `signals`), an area (`security`, `edge`) or a tool. Leave it out if several parts change.
- **Description:** a verb in the present, lower case, no full stop. Aim for 72 characters. Say what changes for others: `fix(i18n): use singular forms for one result`, not `fix: bug`.
- **Body:** only if the reason is not obvious. Explain why, not how. Lines have at most 100 characters.
- **A tool named the branch?** Rename it before the first push: `git branch -m feat/menu-on-phones`.
- **Never** put IP addresses, browser IDs or other personal data into a commit.
