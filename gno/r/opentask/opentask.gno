// Package opentask records projects, tasks, submissions and reviews on
// Gno.land, and derives a portable contributor reputation from accepted work.
package opentask

import (
	"chain/runtime"
	"strconv"
	"strings"
)

type Status string

const (
	Open      Status = "open"
	Claimed   Status = "claimed"
	Submitted Status = "submitted"
	Accepted  Status = "accepted"
	Rejected  Status = "rejected"
)

type Project struct {
	ID          int
	Name        string
	Description string
	Maintainer  address
}

type Task struct {
	ID          int
	ProjectID   int
	Title       string
	Description string
	Skills      []string
	Reward      string
	Deadline    string
	Status      Status
	Contributor address
	WorkURL     string
	Feedback    string
}

type Profile struct {
	Completed int
	Projects  map[int]bool
	Skills    map[string]int
}

var (
	projects []*Project
	tasks    []*Task
	profiles = map[address]*Profile{}
)

func caller() address {
	return runtime.PreviousRealm().Address()
}

func getProject(id int) *Project {
	if id < 0 || id >= len(projects) {
		panic("project not found")
	}
	return projects[id]
}

func getTask(id int) *Task {
	if id < 0 || id >= len(tasks) {
		panic("task not found")
	}
	return tasks[id]
}

// CreateProject registers a project; the caller becomes its maintainer.
func CreateProject(cur realm, name, description string) int {
	if name == "" {
		panic("name required")
	}
	p := &Project{ID: len(projects), Name: name, Description: description, Maintainer: caller()}
	projects = append(projects, p)
	return p.ID
}

// PublishTask adds a task to a project. skills is comma-separated.
func PublishTask(cur realm, projectID int, title, description, skills, reward, deadline string) int {
	p := getProject(projectID)
	if p.Maintainer != caller() {
		panic("only the maintainer can publish tasks")
	}
	t := &Task{
		ID: len(tasks), ProjectID: projectID, Title: title, Description: description,
		Skills: splitSkills(skills), Reward: reward, Deadline: deadline, Status: Open,
	}
	tasks = append(tasks, t)
	return t.ID
}

// ClaimTask assigns an open task to the caller.
func ClaimTask(cur realm, taskID int) {
	t := getTask(taskID)
	if t.Status != Open {
		panic("task is not open")
	}
	t.Status = Claimed
	t.Contributor = caller()
}

// SubmitWork attaches a link to the contributor's completed work.
func SubmitWork(cur realm, taskID int, workURL string) {
	t := getTask(taskID)
	if t.Contributor != caller() {
		panic("only the assigned contributor can submit")
	}
	if t.Status != Claimed && t.Status != Rejected {
		panic("task is not awaiting a submission")
	}
	t.WorkURL = workURL
	t.Status = Submitted
}

// Review lets the maintainer accept or reject a submission with feedback.
// Accepted work is added to the contributor's on-chain reputation.
func Review(cur realm, taskID int, accept bool, feedback string) {
	t := getTask(taskID)
	if getProject(t.ProjectID).Maintainer != caller() {
		panic("only the maintainer can review")
	}
	if t.Status != Submitted {
		panic("nothing to review")
	}
	t.Feedback = feedback
	if !accept {
		t.Status = Rejected
		return
	}
	t.Status = Accepted
	pr, ok := profiles[t.Contributor]
	if !ok {
		pr = &Profile{Projects: map[int]bool{}, Skills: map[string]int{}}
		profiles[t.Contributor] = pr
	}
	pr.Completed++
	pr.Projects[t.ProjectID] = true
	for _, s := range t.Skills {
		pr.Skills[s]++
	}
}

func splitSkills(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		if p := strings.TrimSpace(part); p != "" {
			out = append(out, p)
		}
	}
	return out
}

// Render shows the task board at "" and a contributor profile at "u/<address>".
func Render(path string) string {
	if strings.HasPrefix(path, "u/") {
		return renderProfile(address(strings.TrimPrefix(path, "u/")))
	}
	var b strings.Builder
	b.WriteString("# OpenTask\n\nOpen-source tasks with verifiable, on-chain contribution records.\n\n## Task board\n\n")
	if len(tasks) == 0 {
		b.WriteString("No tasks yet.\n")
	}
	for _, t := range tasks {
		b.WriteString("- **" + t.Title + "** (" + projects[t.ProjectID].Name + ") | " + string(t.Status) +
			" | reward: " + t.Reward + " | skills: " + strings.Join(t.Skills, ", ") + "\n")
	}
	return b.String()
}

func renderProfile(addr address) string {
	pr, ok := profiles[addr]
	if !ok {
		return "# Contributor " + string(addr) + "\n\nNo accepted contributions yet."
	}
	var b strings.Builder
	b.WriteString("# Contributor " + string(addr) + "\n\n")
	b.WriteString("- Accepted contributions: " + strconv.Itoa(pr.Completed) + "\n")
	b.WriteString("- Projects contributed to: " + strconv.Itoa(len(pr.Projects)) + "\n\n## Demonstrated skills\n\n")
	for s, n := range pr.Skills {
		b.WriteString("- " + s + " (" + strconv.Itoa(n) + ")\n")
	}
	return b.String()
}
