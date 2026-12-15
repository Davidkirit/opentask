# OpenTask

**Do the work. Prove your worth. Unlock opportunities.**

OpenTask is a contribution and talent discovery platform. Contributors find real work from real projects, complete it, and build a verified record of what they have done. Projects publish opportunities, review submissions and find reliable contributors by what they have proven. Approved work is recorded on [Gno.land](https://gno.land), so anyone can check it.

Discover → Contribute → Verify → Build reputation → Get discovered

## The problems

- **Finding opportunities.** Contributors struggle to find practical tasks from real projects.
- **Proving ability.** Skills on a CV are claims; approved work on a real project is evidence.
- **Finding reliable contributors.** Projects need a way to see who has delivered, and for whom.

## How it works

**Contributors** create a profile (handle, headline, skills, interests), discover opportunities by category and skill, claim one or apply for it, submit evidence (pull requests, repositories, design files, docs, reports), get feedback, and resubmit until it is approved. Each approval becomes a contribution record on their public profile.

**Projects** register with a name, description, logo, links and admins, then publish opportunities with a category, skills, requirements and acceptance criteria, submission instructions, an optional reward and a deadline. Each opportunity is either *claim* (first come) or *apply* (admins choose from applicants). Admins approve, request changes or reject.

**Rules the realm enforces**
- Only approved work becomes a verified record.
- Nobody verifies their own work: admins can't take their own project's opportunities, and a contributor later made admin still can't approve themselves.
- Asking for changes or rejecting needs written feedback. A rejection reopens the opportunity for others.
- At most 3 active opportunities per contributor.

**Categories:** development, design and writing in the MVP; research, marketing and community are already accepted by the realm.

**On-chain:** projects and their admins, opportunities, submission links, review decisions, contribution records and profile handles. **Off-chain:** the evidence itself (it stays where it is hosted). No email, phone or other personal data is stored.

Not in scope: payments or escrow, a job board, learning content, social features.

## Repository layout

```
opentask/
├── gno/r/opentask/          # Gno realm
│   ├── opentask.gno         #   projects, admins, opportunities, applications, submissions, reviews, records, profiles
│   ├── json.gno             #   JSON getters the website reads (Get*)
│   ├── render.gno           #   gnoweb pages: the public proof
│   └── opentask_test.gno    #   flow, permission and validation tests
├── web/                     # Next.js website
│   ├── app/                 #   /, /discover, /opportunities/[id], /projects, /projects/[id], /talent, /u/[address], /c/[id], /dashboard
│   ├── lib/rules.ts         #   the realm's rules, mirrored for the in-browser demo
│   ├── lib/demo-story.json  #   the demo story, shared by the website demo and scripts/seed.mjs
│   └── scripts/drift-check.mts  # compares a seeded chain with the demo, field by field
└── scripts/                 # local node, demo accounts, seeding
```

## The realm

Opportunity lifecycle: `open → assigned → submitted → approved`, with `submitted → revision → submitted` for changes and `submitted → open` on rejection.

| Function | Who | Notes |
|---|---|---|
| `SetProfile(handle, headline, skills, interests)` | anyone | Self-declared; shown apart from proven skills |
| `CreateProject(name, description, logoURL, links)` | anyone | Caller becomes owner and first admin |
| `UpdateProject(projectID, description, logoURL, links)` | admin | |
| `AddAdmin` / `RemoveAdmin(projectID, address)` | owner | Owner can't be removed |
| `PublishTask(projectID, title, description, category, skills, requirements, instructions, reward, deadline, mode)` | admin | `mode` is `claim` or `apply` |
| `ClaimTask(taskID)` | contributor | Claim mode; not an admin; deadline; 3 active max |
| `Apply(taskID, note)` / `AssignTask(taskID, applicant)` | contributor / admin | Apply mode; assigning declines the others |
| `ReleaseTask(taskID)` | contributor or admin | Back to open |
| `SubmitWork(taskID, evidence, note)` | assignee | Evidence: one `kind\|url` per line, kinds `pr repo design doc report other` |
| `Review(taskID, decision, feedback)` | admin, not the contributor | `approve` writes a contribution record; `revise`; `reject` |

Getters return JSON: `GetProjects`, `GetProject`, `GetTasks(status, projectID)`, `GetTask`, `GetContributions(address)`, `GetContribution`, `GetProfile`, `GetContributors`.

`Render` serves the public proof pages: `""` board, `p/<id>` project, `t/<id>` opportunity with its full decision history, `c/<id>` verified contribution, `u/<address>` profile.

## Running it

### Realm

Requires the [Gno toolchain](https://docs.gno.land) (`gno`, `gnodev`, `gnokey`).

```bash
cd gno/r/opentask && gno test .   # run the tests

scripts/dev.sh                    # local node (RPC :26657) + gnoweb (:8888), demo accounts funded
scripts/seed.sh                   # in a second terminal: replays web/lib/demo-story.json (47 transactions)
cd web && npx tsx scripts/drift-check.mts   # check the chain matches the website demo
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

- **Demo** runs on built-in sample data. Pick a demo account from the wallet menu to set up a profile, claim, apply, submit, review and assign. Demo actions are saved in the browser; "Reset demo data" in the wallet menu starts over.
- **Live** reads the realm with `vm/qeval_json` and signs transactions with the [Adena](https://adena.app) wallet. It turns on when `NEXT_PUBLIC_REALM_PATH` is set, and is then the default, with a Live / Demo switch in the header. A link ending in `?mode=demo` or `?mode=live` opens that mode. With `scripts/dev.sh` and `scripts/seed.sh` running: `NEXT_PUBLIC_REALM_PATH=gno.land/r/davidkirit/opentask npm run dev`.

### Deploying to testnet

The current public testnet is Onyx (`onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443`, faucet at faucet.gno.land). Username namespaces aren't supported yet, so the realm deploys under the deployer's address, `gno.land/r/<g1address>/opentask`.

`node scripts/deploy.mjs` opens a local page that deploys the realm with your Adena wallet (no Gno toolchain needed), sets the right `module` path in the deployed copy, and writes `NEXT_PUBLIC_REALM_PATH` to `web/.env.local`. Set the same value on the website's host and redeploy. The realm reads its own path at deploy time, so its page links stay correct.

## Status

Built for the Gno.land hackathon on DoraHacks. Work in progress.
