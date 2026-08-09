# AI Agent Workflow Builder — Technical Write-Up

## 1. Schema Design Reasoning

### Core Entity Model

The schema follows a clear hierarchy: **Organization → Workflows → Steps/Triggers → Runs → Step Runs**.

**Organizations** are the top-level tenant. Every piece of data belongs to an org, and every access check traces back to org membership. The `quota_limit` and `quota_used` fields are stored directly on the org to avoid expensive aggregation queries during quota enforcement — the Action handler simply compares two integers.

**org_members** is the pivot table that maps users to organizations with a role. The composite unique constraint `(org_id, user_id)` prevents duplicate memberships. Roles are stored as a CHECK-constrained text field (`owner`, `editor`, `viewer`) rather than a separate roles table, because the role set is fixed and small.

**Workflows** belong to an org and contain ordered steps and triggers. The `created_by` field tracks authorship, while `is_active` allows soft-disabling without deletion.

**workflow_steps** uses a `step_order` integer with a unique constraint `(workflow_id, step_order)` to enforce ordering. The `config` JSONB column stores step-type-specific configuration (LLM prompts, HTTP endpoints, conditions, etc.), keeping the schema generic while allowing rich per-type configuration.

**workflow_runs** captures each execution instance. The `status` field supports five states: `pending`, `running`, `paused`, `completed`, `failed`. The `paused` state is critical for approval gates — it represents a run that is partially complete and awaiting human intervention.

**step_runs** tracks individual step execution within a run. Key fields include `attempt_count` for retry tracking, `approved_by`/`approved_at` for approval gates, and `input`/`output` JSONB columns for data flow between steps.

### Aggregation View

`org_usage_stats` is a PostgreSQL VIEW that computes:
- `runs_this_month`: Count of runs created in the current calendar month
- `avg_run_duration_seconds`: Average execution time of completed runs

This is tracked as a Hasura table with an object relationship from `organizations`, making it queryable via `organization { usage_stats { ... } }`.

## 2. Two-Layer Permission Enforcement

### Layer 1 — Hasura Row-Level Permissions (Org + Role Scoping)

Every Hasura permission uses **relationship-based filters** that traverse from the target table through `organization → members` to verify two things simultaneously:

1. **Org membership**: `user_id: { _eq: X-Hasura-User-Id }`
2. **Role authorization**: `role: { _in: ["owner", "editor"] }` (where applicable)

Example for `workflows` SELECT permission:
```yaml
filter:
  organization:
    members:
      user_id:
        _eq: X-Hasura-User-Id
```

This filter evaluates a JOIN path: `workflows.org_id → organizations.id → org_members.org_id WHERE org_members.user_id = <caller>`. A user in Org B gets zero rows from Org A — not a 403 error, but an **empty result set**. This makes ID-guessing attacks impossible because the data is simply invisible.

For deeper tables like `step_runs`, the filter chain extends:
```yaml
filter:
  workflow_run:
    workflow:
      organization:
        members:
          user_id:
            _eq: X-Hasura-User-Id
```

**Why relationship filters instead of `_exists`?**
Relationship-based filters are more readable, follow the natural data model, and Hasura optimizes them into efficient SQL JOINs. They also make the permission logic self-documenting.

**Why not custom Hasura roles?**
nhost Auth issues JWTs with a default role (typically `user`). Using a single Hasura role and checking the application-level role via `org_members.role` in filter expressions lets us support users who belong to multiple organizations with different roles — something per-JWT roles can't do cleanly.

### Layer 2 — Action Handler Code (Step-Level Gating)

Some authorization decisions **cannot be expressed as row-level database permissions** because they involve business logic at execution time:

1. **Step type restrictions**: Only `owner` can add `db_write`, `notify`, or webhook trigger steps. This is checked in the Action handler before step execution, because the step type affects what external systems are accessed.

2. **Approval gate clearance**: When a user calls `approveStep(step_run_id)`, the handler:
   - Looks up the step_run → workflow_run → workflow → org_id
   - Queries `org_members` for the caller's role in that org
   - Rejects if the caller is not `owner` or `editor`
   - Only then updates the step and resumes execution

This is fundamentally a **mid-execution authorization decision** — the database permission for `step_runs` UPDATE is `backend_only: true`, meaning only the admin-secret-authenticated function can write to it. The function itself performs the role check.

**Why can't this be a database permission?**
Because clearing an approval gate isn't just updating a row — it triggers the resumption of the workflow execution engine. The decision to resume must be coupled with the authorization check in the same atomic operation within the function handler.

## 3. Approval Gate Pause/Resume Implementation

### Pause Flow

1. The step execution engine encounters a step with `step_type: 'approval_gate'`
2. The engine updates the `step_runs` row: `status: 'paused'`
3. The engine updates the `workflow_runs` row: `status: 'paused'`
4. The Action handler returns `{ status: 'paused', message: 'Awaiting approval' }`
5. The GraphQL subscription on `step_runs` immediately pushes the new state to any connected clients
6. The frontend renders an "Approve" button on the paused step

### Resume Flow

1. An owner/editor clicks "Approve", calling `approveStep(step_run_id)`
2. The `approveStep` handler:
   a. Fetches the step_run and verifies `status === 'paused'`
   b. Fetches the workflow_run → workflow → org_id
   c. Queries `org_members` for the caller's user_id + org_id → gets their role
   d. If role is not `owner` or `editor`, returns HTTP 403
   e. Updates the step_run: `status: 'completed'`, `approved_by: userId`, `approved_at: now()`
   f. Updates the workflow_run: `status: 'running'`
   g. Fetches remaining steps (step_order > current) and resumes sequential execution
   h. Each remaining step is executed the same way as in the initial run
3. The subscription reflects each step's progress in real-time

### Why This Design?

- **Decoupled from the trigger**: The run is started by one user/trigger but can be approved by a different user, possibly hours later
- **Resumable**: The step execution engine is stateless — it receives the workflow_run_id and the current position, then continues from there
- **Observable**: Every status change is written to `step_runs`, which the subscription automatically broadcasts
- **Secure**: The approval check happens in application code (Layer 2), not database permissions, because it's a runtime authorization decision that gates side effects (resuming execution)
