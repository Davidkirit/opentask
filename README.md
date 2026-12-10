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
├── gno/r/opentask/     # Gno realm: projects, tasks, submissions, reviews, reputation
├── docs/ROADMAP.md     # Expansion strategy
└── README.md
```

## Running the realm locally

Requires the [Gno toolchain](https://docs.gno.land) (`gno`, `gnodev`, `gnokey`).

```bash
cd gno/r/opentask
gno test .        # run tests
gnodev .          # start a local node with the realm loaded
```

Then open the local gnoweb URL printed by `gnodev` and visit `/r/davidkirit/opentask`.

## Status

Early scaffold for the Gno.land hackathon on DoraHacks. Work in progress.

## License

MIT
