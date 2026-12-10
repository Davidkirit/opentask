# OpenTask

**From open-source contributions to a global talent network.**

OpenTask connects open-source projects with contributors, and turns every accepted contribution into a verifiable, portable reputation recorded on [Gno.land](https://gno.land).

## The problem

- Projects struggle to find reliable contributors.
- Contributors struggle to find meaningful projects.
- Good work goes unnoticed.
- Projects need ways to review and verify submissions.
- Contributors have no portable record of the work they've actually done.

## How it works

**For projects**
1. Create a project
2. Publish tasks or issues
3. Define requirements, deadlines and rewards
4. Review applications and submissions
5. Approve completed work

**For contributors**
1. Discover open tasks
2. Find projects that match their skills
3. Apply for or claim tasks
4. Submit their work
5. Build a verifiable contribution history

## The differentiator: portable contributor reputation

OpenTask is not another bounty board. Its core is a reputation built from evidence, not self-reported skills. A contributor profile shows:

- Completed contributions
- Projects contributed to
- Accepted submissions
- Skills demonstrated through real work
- Reviews and endorsements from maintainers

Because these records live on Gno.land, they can be verified by anyone and carried beyond OpenTask.

## Hackathon scope

| # | Feature | Description |
|---|---------|-------------|
| 1 | Project Dashboard | Projects create and manage their spaces |
| 2 | Task Board | Contributors discover available tasks |
| 3 | Task Details | Requirements, skills, deadlines and rewards |
| 4 | Submission System | Contributors submit completed work |
| 5 | Review System | Maintainers approve or reject with feedback |
| 6 | Contributor Profiles | Completed tasks and contribution history |
| 7 | On-chain Records | Gno.land stores the verifiable contribution records |

Gno.land is central to the product, not just a place to deploy a token.

## Repository layout

```
opentask/
├── gno/r/opentask/          # Gno realm
│   ├── opentask.gno         #   projects, tasks, claims, reviews, endorsements, reputation
│   ├── json.gno             #   JSON getters the website reads
│   ├── render.gno           #   gnoweb pages: board, p/<id>, t/<id>, u/<address>
│   └── opentask_test.gno    #   full flow + permission tests
├── web/                     # Next.js website
│   ├── app/                 #   landing, /tasks, /tasks/[id], /projects, /projects/[id], /dashboard, /u/[address]
│   ├── components/          #   TaskCard, StatusBadge, Stepper, ProfileStats, WalletButton…
│   └── lib/                 #   backend.ts (RPC + Adena, or in-browser demo), store.tsx, types.ts
├── docs/ROADMAP.md
└── README.md
```

## The realm

Task lifecycle: `open → claimed → submitted → accepted | rejected` (a rejected task can be resubmitted; a claimed task can be released).

| Function | Caller | What it does |
|---|---|---|
| `CreateProject(name, description, repoURL)` | anyone | Caller becomes the maintainer |
| `PublishTask(projectID, title, description, skills, reward, deadline)` | maintainer | `skills` comma-separated, `deadline` unix seconds (0 = none) |
| `ClaimTask(taskID)` | contributor | Not the maintainer; at most 3 active claims; not past the deadline |
| `ReleaseTask(taskID)` | contributor or maintainer | Gives a claimed task back to the board |
| `SubmitWork(taskID, workURL)` | assignee | Link to the PR, commit or doc |
| `Review(taskID, accept, feedback)` | maintainer | Accepting adds the task, project and skills to the contributor's profile |
| `Endorse(taskID, note)` | maintainer | One public note per accepted task, shown on the profile |

Read-only, returning JSON: `GetProjects()`, `GetProject(id)`, `GetTasks(status, projectID)`, `GetTask(id)`, `GetProfile(addr)`, `GetContributors()`.
Every action emits an event (`ProjectCreated`, `TaskClaimed`, `WorkAccepted`, …).

`Render` serves the on-chain proof pages: `""` task board, `p/<id>` project, `t/<id>` task record, `u/<address>` contributor reputation. Every stat on the website links to one of them.

## Running it

### Realm

Requires the [Gno toolchain](https://docs.gno.land) (`gno`, `gnodev`, `gnokey`).

```bash
cd gno/r/opentask && gno test .   # run the tests

scripts/dev.sh                    # local node (RPC :26657) + gnoweb (:8888), demo accounts funded
scripts/seed.sh                   # in a second terminal: 4 projects, 12 tasks, 3 contributors
```

`dev.sh` passes extra flags to gnodev. To fund your own Adena account for testing:
`scripts/dev.sh -add-account <your g1 address>=100000000000ugnot`.

gnodev keeps the chain in memory: restarting it wipes the data, so run `seed.sh` again.
The demo accounts are derived from gnodev's public dev mnemonic (see `scripts/dev-accounts.sh`).
Never use them on a real network.

### Website

```bash
cd web
cp .env.example .env.local   # optional: defaults to demo mode
npm install
npm run dev                  # http://localhost:3000
```

- **Demo mode** (`NEXT_PUBLIC_DATA_SOURCE=mock`, the default) runs on built-in demo data. Pick a demo account from the wallet menu to claim, submit, review and endorse. Demo actions are saved in the browser; "Reset demo data" in the wallet menu starts over.
- **Chain mode** (`NEXT_PUBLIC_DATA_SOURCE=chain`) reads the realm with `vm/qeval_json` and signs transactions with the [Adena](https://adena.app) wallet. With `scripts/dev.sh` and `scripts/seed.sh` running: `NEXT_PUBLIC_DATA_SOURCE=chain npm run dev`.

### Deploying to testnet

The current public testnet is Onyx (`onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`, faucet at faucet.gno.land). Username namespaces aren't supported yet, so the realm deploys under the deployer's address, `gno.land/r/<g1address>/opentask`; set `module` in `gnomod.toml` and `NEXT_PUBLIC_REALM_PATH` to match. The realm reads its own path at deploy time, so its page links stay correct.

## Status

Built for the Gno.land hackathon on DoraHacks. Work in progress.
