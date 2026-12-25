# Tasks

## Overview

Use Tasks to plan work in an Aides Area. Keep a list of deadlines, decide
what needs attention today and reopen a task if there is more to do.

## Features

- Give each task a title, a due date and a low, normal or high priority.
- Open a row to change its details, mark it done, reopen it or delete it.
- Review up to 500 tasks in due date order. Filter queries by title, status,
  priority or due date through an authorized agent.
- Add the optional **Due today or overdue** widget to see up to 25 open
  tasks, earliest deadline first. It uses the workspace host's calendar day.

## Getting started

1. Install Tasks from the official signed catalog in Aides.
2. Add Tasks to an Area, select a dedicated Tasks dataset and allow the view
   to read and save tasks.
3. Open **Tasks** and choose **New task**. Enter a title and due date,
   check the status and priority, then choose **Save** and review the change.

## Examples

Create “Study optics” with **High** priority and a due date of today. Leave
the status **Open**. When the widget refreshes, look for the task among the
first 25 deadlines. Open its row in Tasks, select **Done** and save. The task
leaves the queue. Choose **Open** and save again to put it back.

With agent read access, try “Which high-priority tasks are still open?”
For an approved change, try “Create a high-priority task called Prepare
slides due tomorrow.” Check the date and task details before approving.

## Requirements

Use Aides 0.8.0 or later. The view and widget support English and Simplified
Chinese. No separate account or external task service is required.

## Permissions

- Allow `list` for the view to read the selected dataset. The read-only
  widget uses `due`, which calls `list` to find open tasks through today.
- Allow `save` to create or update a task. Grant `delete` only if you want
  to remove individual tasks. Agent operations need a separate grant.
- Review edits against the latest task. If a change conflicts, reload the
  list and compare the details. If the outcome is uncertain, check the
  operation receipt before trying again.

Removing the component leaves its dataset in the workspace.

## Development

Use Node.js 24.12 or later. Both reusable workflows must pin the same
reviewed tools commit. From the repository root, check out that revision
and run the offline checks with synthetic records.

~~~sh
git clone https://github.com/Aides-Project/components.git .aides-tools
git -C .aides-tools checkout --detach "$(awk -F@ '/uses: Aides-Project/{print $2}' .github/workflows/check.yml)"
node .aides-tools/cli/index.mts inspect
node .aides-tools/cli/index.mts locales
node .aides-tools/cli/index.mts validate
node .aides-tools/cli/index.mts test component test/fixtures/contracts.json
node --test test/*.test.mjs
node .aides-tools/cli/index.mts package
node .aides-tools/cli/index.mts verify dist/tasks-1.0.0.zip dist/tasks-1.0.0.zip.sha256
~~~

Set `AIDES_DESKTOP` to an isolated debug build. Preview the view and widget
in both languages and repeat for the empty, denied and error states.

~~~sh
node .aides-tools/cli/index.mts preview component views/tasks.json normal test/preview.json en
node .aides-tools/cli/index.mts preview component widgets/due.json normal test/preview.json zh-Hans
~~~

Use a disposable debug AidesServer and follow the
[isolated installation guide](https://github.com/Aides-Project/components/blob/828107a216a45b46ed651277db66817246dd186d/docs/development.md#reproduce-an-isolated-installation)
to test the archive. Official GitHub releases provide change notes only.

Tasks uses schema 1 and presentation 4. Dataset version 1 creates a new
collection with no migration. Read the current dataset revision before
writing and include the observed record version when editing or deleting.
See the [public specification](https://github.com/Aides-Project/components/tree/828107a216a45b46ed651277db66817246dd186d/specifications/v1).

## Contributing

Follow the [contribution guide](CONTRIBUTING.md) and
[development checklist](AGENTS.md). Include a synthetic regression case,
describe permission or compatibility changes and update the
[changelog](CHANGELOG.md) for user-visible changes.

## License

[MIT](LICENSE). Keep the copyright and permission notice in copies.
