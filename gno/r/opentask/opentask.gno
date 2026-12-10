// Package opentask records projects, tasks, submissions and reviews on
// Gno.land, and derives a portable contributor reputation from accepted work.
//
// Task lifecycle: open -> claimed -> submitted -> accepted | rejected.
// A rejected task can be resubmitted by the same contributor; a claimed task
// can be released back to open.
package opentask

import (
	"chain"
	"strconv"
	"strings"
	"time"

	"gno.land/p/nt/avl/v0"
)

type Status string

const (
	Open      Status = "open"
	Claimed   Status = "claimed"
	Submitted Status = "submitted"
	Accepted  Status = "accepted"
	Rejected  Status = "rejected"
)

// MaxActiveClaims limits how many unfinished tasks one address can hold,
// so nobody can lock up the board.
const MaxActiveClaims = 3

type Project struct {
	ID          int
	Name        string
	Description string
	RepoURL     string
	Maintainer  address
	CreatedAt   int64
}

type Task struct {
	ID          int
	ProjectID   int
	Title       string
	Description string
	Skills      []string
	Reward      string
	Deadline    int64 // unix seconds, 0 = no deadline
	Status      Status
	Contributor address
	WorkURL     string
	Feedback    string
	Endorsed    bool
	CreatedAt   int64
	ClaimedAt   int64
	SubmittedAt int64
	ReviewedAt  int64
}

type Endorsement struct {
	TaskID    int
	From      address
	Note      string
	CreatedAt int64
}

type SkillCount struct {
	Name  string
	Count int
}

// Profile is a contributor's reputation. Every number in it is derived from
// reviewed work recorded in this realm; nothing is self-reported.
type Profile struct {
	Address       address
	Accepted      int
	Submissions   int
	Rejected      int
	Projects      []int
	Skills        []SkillCount
	AcceptedTasks []int
	Endorsements  []*Endorsement
	ActiveClaims  int
}

var (
	projects []*Project
	tasks    []*Task
	profiles = avl.NewTree() // address -> *Profile
)

func now() int64 { return time.Now().Unix() }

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

func getProfile(addr address) (*Profile, bool) {
	v := profiles.Get(addr.String())
	if v == nil {
		return nil, false
	}
	return v.(*Profile), true
}

func mustProfile(addr address) *Profile {
	if p, ok := getProfile(addr); ok {
		return p
	}
	p := &Profile{Address: addr}
	profiles.Set(addr.String(), p)
	return p
}

func (t *Task) Overdue() bool {
	return t.Deadline > 0 && now() > t.Deadline &&
		(t.Status == Open || t.Status == Claimed || t.Status == Rejected)
}

func itoa(i int) string { return strconv.Itoa(i) }

// CreateProject registers a project; the caller becomes its maintainer.
func CreateProject(cur realm, name, description, repoURL string) int {
	name = strings.TrimSpace(name)
	if name == "" {
		panic("name required")
	}
	p := &Project{
		ID: len(projects), Name: name, Description: description, RepoURL: repoURL,
		Maintainer: cur.Previous().Address(), CreatedAt: now(),
	}
	projects = append(projects, p)
	chain.Emit("ProjectCreated", "id", itoa(p.ID), "maintainer", p.Maintainer.String())
	return p.ID
}

// PublishTask adds a task to a project. skills is comma-separated; deadline
// is a unix timestamp in seconds (0 for none).
func PublishTask(cur realm, projectID int, title, description, skills, reward string, deadline int64) int {
	p := getProject(projectID)
	if p.Maintainer != cur.Previous().Address() {
		panic("only the maintainer can publish tasks")
	}
	title = strings.TrimSpace(title)
	if title == "" {
		panic("title required")
	}
	if deadline != 0 && deadline <= now() {
		panic("deadline must be in the future")
	}
	t := &Task{
		ID: len(tasks), ProjectID: projectID, Title: title, Description: description,
		Skills: splitSkills(skills), Reward: reward, Deadline: deadline, Status: Open, CreatedAt: now(),
	}
	tasks = append(tasks, t)
	chain.Emit("TaskPublished", "id", itoa(t.ID), "project", itoa(projectID))
	return t.ID
}

// ClaimTask assigns an open task to the caller.
func ClaimTask(cur realm, taskID int) {
	t := getTask(taskID)
	caller := cur.Previous().Address()
	if t.Status != Open {
		panic("task is not open")
	}
	if getProject(t.ProjectID).Maintainer == caller {
		panic("maintainers cannot claim their own tasks")
	}
	if t.Deadline > 0 && now() > t.Deadline {
		panic("task deadline has passed")
	}
	pr := mustProfile(caller)
	if pr.ActiveClaims >= MaxActiveClaims {
		panic("too many active claims: finish or release one first")
	}
	pr.ActiveClaims++
	t.Status = Claimed
	t.Contributor = caller
	t.ClaimedAt = now()
	chain.Emit("TaskClaimed", "id", itoa(t.ID), "contributor", caller.String())
}

// ReleaseTask gives a claimed task back to the board. The contributor or the
// maintainer can call it (the maintainer only to free a stalled task).
func ReleaseTask(cur realm, taskID int) {
	t := getTask(taskID)
	caller := cur.Previous().Address()
	if t.Status != Claimed && t.Status != Rejected {
		panic("task is not claimed")
	}
	if caller != t.Contributor && caller != getProject(t.ProjectID).Maintainer {
		panic("only the contributor or maintainer can release a task")
	}
	mustProfile(t.Contributor).ActiveClaims--
	chain.Emit("TaskReleased", "id", itoa(t.ID), "contributor", t.Contributor.String())
	t.Status = Open
	t.Contributor = ""
	t.WorkURL = ""
	t.Feedback = ""
	t.ClaimedAt = 0
	t.SubmittedAt = 0
	t.ReviewedAt = 0
}

// SubmitWork attaches a link to the contributor's completed work.
func SubmitWork(cur realm, taskID int, workURL string) {
	t := getTask(taskID)
	if t.Contributor != cur.Previous().Address() {
		panic("only the assigned contributor can submit")
	}
	if t.Status != Claimed && t.Status != Rejected {
		panic("task is not awaiting a submission")
	}
	if strings.TrimSpace(workURL) == "" {
		panic("work URL required")
	}
	t.WorkURL = workURL
	t.Status = Submitted
	t.SubmittedAt = now()
	mustProfile(t.Contributor).Submissions++
	chain.Emit("WorkSubmitted", "id", itoa(t.ID), "contributor", t.Contributor.String())
}

// Review lets the maintainer accept or reject a submission with feedback.
// Accepted work is added to the contributor's on-chain reputation.
func Review(cur realm, taskID int, accept bool, feedback string) {
	t := getTask(taskID)
	if getProject(t.ProjectID).Maintainer != cur.Previous().Address() {
		panic("only the maintainer can review")
	}
	if t.Status != Submitted {
		panic("nothing to review")
	}
	t.Feedback = feedback
	t.ReviewedAt = now()
	pr := mustProfile(t.Contributor)
	if !accept {
		t.Status = Rejected
		pr.Rejected++
		chain.Emit("WorkRejected", "id", itoa(t.ID), "contributor", t.Contributor.String())
		return
	}
	t.Status = Accepted
	pr.ActiveClaims--
	pr.Accepted++
	pr.AcceptedTasks = append(pr.AcceptedTasks, t.ID)
	if !containsInt(pr.Projects, t.ProjectID) {
		pr.Projects = append(pr.Projects, t.ProjectID)
	}
	for _, s := range t.Skills {
		addSkill(pr, s)
	}
	chain.Emit("WorkAccepted", "id", itoa(t.ID), "contributor", t.Contributor.String())
}

// Endorse lets the maintainer leave one public note on accepted work.
// It shows on the contributor's profile.
func Endorse(cur realm, taskID int, note string) {
	t := getTask(taskID)
	caller := cur.Previous().Address()
	if getProject(t.ProjectID).Maintainer != caller {
		panic("only the maintainer can endorse")
	}
	if t.Status != Accepted {
		panic("only accepted work can be endorsed")
	}
	if t.Endorsed {
		panic("already endorsed")
	}
	note = strings.TrimSpace(note)
	if note == "" || len(note) > 280 {
		panic("note must be 1-280 characters")
	}
	t.Endorsed = true
	pr := mustProfile(t.Contributor)
	pr.Endorsements = append(pr.Endorsements, &Endorsement{TaskID: t.ID, From: caller, Note: note, CreatedAt: now()})
	chain.Emit("Endorsed", "id", itoa(t.ID), "contributor", t.Contributor.String())
}

func addSkill(pr *Profile, s string) {
	for i := range pr.Skills {
		if pr.Skills[i].Name == s {
			pr.Skills[i].Count++
			return
		}
	}
	pr.Skills = append(pr.Skills, SkillCount{Name: s, Count: 1})
}

func containsInt(xs []int, x int) bool {
	for _, v := range xs {
		if v == x {
			return true
		}
	}
	return false
}

func splitSkills(s string) []string {
	var out []string
	for _, part := range strings.Split(s, ",") {
		if p := strings.ToLower(strings.TrimSpace(part)); p != "" {
			out = append(out, p)
		}
	}
	return out
}
