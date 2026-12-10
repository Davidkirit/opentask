package opentask

// Render serves human-readable pages on gnoweb. They double as the on-chain
// proof the website links to:
//
//	""            task board
//	"p/<id>"      project page with its tasks
//	"t/<id>"      task record: status, contributor, work, review
//	"u/<address>" contributor reputation

import (
	"chain/runtime/unsafe"
	"strconv"
	"strings"
	"time"
)

// base is the gnoweb URL prefix for this realm's own sub-pages, e.g.
// "/r/g1abc.../opentask:". It is read once at deploy time so the links stay
// right whichever namespace the realm is deployed under.
var base = strings.TrimPrefix(unsafe.CurrentRealm().PkgPath(), "gno.land") + ":"

func Render(path string) string {
	switch {
	case strings.HasPrefix(path, "u/"):
		return renderProfile(address(strings.TrimPrefix(path, "u/")))
	case strings.HasPrefix(path, "p/"):
		id, err := strconv.Atoi(strings.TrimPrefix(path, "p/"))
		if err != nil || id < 0 || id >= len(projects) {
			return "# Project not found"
		}
		return renderProject(projects[id])
	case strings.HasPrefix(path, "t/"):
		id, err := strconv.Atoi(strings.TrimPrefix(path, "t/"))
		if err != nil || id < 0 || id >= len(tasks) {
			return "# Task not found"
		}
		return renderTask(tasks[id])
	}
	return renderBoard()
}

func renderBoard() string {
	var b strings.Builder
	b.WriteString("# OpenTask\n\nOpen-source tasks with verifiable, on-chain contribution records.\n\n")
	b.WriteString("## Projects\n\n")
	if len(projects) == 0 {
		b.WriteString("No projects yet.\n")
	}
	for _, p := range projects {
		b.WriteString("- [" + esc(p.Name) + "](" + base + "p/" + itoa(p.ID) + ")\n")
	}
	b.WriteString("\n## Task board\n\n")
	if len(tasks) == 0 {
		b.WriteString("No tasks yet.\n")
	}
	for _, t := range tasks {
		b.WriteString(taskLine(t))
	}
	return b.String()
}

func taskLine(t *Task) string {
	line := "- [" + esc(t.Title) + "](" + base + "t/" + itoa(t.ID) + ") (" + esc(projects[t.ProjectID].Name) + ") | " + statusLabel(t)
	if t.Reward != "" {
		line += " | reward: " + esc(t.Reward)
	}
	if len(t.Skills) > 0 {
		line += " | skills: " + strings.Join(t.Skills, ", ")
	}
	return line + "\n"
}

func statusLabel(t *Task) string {
	if t.Overdue() {
		return "**" + string(t.Status) + " (overdue)**"
	}
	return "**" + string(t.Status) + "**"
}

func renderProject(p *Project) string {
	var b strings.Builder
	b.WriteString("# " + esc(p.Name) + "\n\n" + esc(p.Description) + "\n\n")
	if p.RepoURL != "" {
		b.WriteString("- Repository: " + esc(p.RepoURL) + "\n")
	}
	b.WriteString("- Maintainer: [" + p.Maintainer.String() + "](" + base + "u/" + p.Maintainer.String() + ")\n")
	b.WriteString("- Created: " + date(p.CreatedAt) + "\n\n## Tasks\n\n")
	n := 0
	for _, t := range tasks {
		if t.ProjectID == p.ID {
			b.WriteString(taskLine(t))
			n++
		}
	}
	if n == 0 {
		b.WriteString("No tasks yet.\n")
	}
	return b.String()
}

func renderTask(t *Task) string {
	p := projects[t.ProjectID]
	var b strings.Builder
	b.WriteString("# Task #" + itoa(t.ID) + ": " + esc(t.Title) + "\n\n")
	b.WriteString(esc(t.Description) + "\n\n")
	b.WriteString("- Project: [" + esc(p.Name) + "](" + base + "p/" + itoa(p.ID) + ")\n")
	b.WriteString("- Status: " + statusLabel(t) + "\n")
	if len(t.Skills) > 0 {
		b.WriteString("- Skills: " + strings.Join(t.Skills, ", ") + "\n")
	}
	if t.Reward != "" {
		b.WriteString("- Reward: " + esc(t.Reward) + "\n")
	}
	if t.Deadline > 0 {
		b.WriteString("- Deadline: " + date(t.Deadline) + "\n")
	}
	b.WriteString("- Published: " + date(t.CreatedAt) + "\n")
	if t.Contributor != "" {
		b.WriteString("- Contributor: [" + t.Contributor.String() + "](" + base + "u/" + t.Contributor.String() + ")\n")
		b.WriteString("- Claimed: " + date(t.ClaimedAt) + "\n")
	}
	if t.WorkURL != "" {
		b.WriteString("- Work: " + esc(t.WorkURL) + " (submitted " + date(t.SubmittedAt) + ")\n")
	}
	if t.ReviewedAt > 0 {
		b.WriteString("- Reviewed: " + date(t.ReviewedAt) + "\n")
	}
	if t.Feedback != "" {
		b.WriteString("\n## Maintainer feedback\n\n> " + esc(t.Feedback) + "\n")
	}
	return b.String()
}

func renderProfile(addr address) string {
	pr, ok := getProfile(addr)
	var b strings.Builder
	b.WriteString("# Contributor " + addr.String() + "\n\n")
	if !ok || pr.Submissions == 0 {
		b.WriteString("No submissions yet.\n")
		return b.String()
	}
	b.WriteString("- Accepted contributions: " + itoa(pr.Accepted) + "\n")
	b.WriteString("- Submissions: " + itoa(pr.Submissions) + "\n")
	b.WriteString("- Projects contributed to: " + itoa(len(pr.Projects)) + "\n\n")
	b.WriteString("## Demonstrated skills\n\n")
	if len(pr.Skills) == 0 {
		b.WriteString("None yet.\n")
	}
	for _, s := range pr.Skills {
		b.WriteString("- " + s.Name + " (" + itoa(s.Count) + ")\n")
	}
	b.WriteString("\n## Accepted work\n\n")
	if len(pr.AcceptedTasks) == 0 {
		b.WriteString("None yet.\n")
	}
	for _, id := range pr.AcceptedTasks {
		t := tasks[id]
		b.WriteString("- [" + esc(t.Title) + "](" + base + "t/" + itoa(id) + ") for " + esc(projects[t.ProjectID].Name) + ", " + date(t.ReviewedAt) + "\n")
	}
	if len(pr.Endorsements) > 0 {
		b.WriteString("\n## Endorsements\n\n")
		for _, e := range pr.Endorsements {
			b.WriteString("> " + esc(e.Note) + "\n>\n> by [" + e.From.String() + "](" + base + "u/" + e.From.String() + ") on [task #" + itoa(e.TaskID) + "](" + base + "t/" + itoa(e.TaskID) + ")\n\n")
		}
	}
	return b.String()
}

func date(unix int64) string {
	if unix == 0 {
		return "-"
	}
	return time.Unix(unix, 0).UTC().Format("2006-01-02")
}

// esc keeps user text from breaking the page's markdown structure.
func esc(s string) string {
	r := strings.NewReplacer("\n", " ", "[", "\\[", "]", "\\]", "<", "&lt;", ">", "&gt;", "*", "\\*", "_", "\\_", "`", "\\`")
	return r.Replace(s)
}
