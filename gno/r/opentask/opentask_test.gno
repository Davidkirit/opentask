package opentask

import (
	"strings"
	"testing"
	"time"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
)

// Note: testing.SetRealm only applies in the test function's own frame, so
// every test switches callers inline.

var (
	owner  = testutils.TestAddress("owner")
	admin2 = testutils.TestAddress("admin2")
	alice  = testutils.TestAddress("alice")
	bob    = testutils.TestAddress("bob")
)

const ev = "pr|https://github.com/org/repo/pull/1\ndesign|https://figma.com/file/abc"

func reset() {
	projects = nil
	tasks = nil
	contributions = nil
	profiles = avl.NewTree()
}

func future() int64 { return time.Now().Unix() + 7*86400 }

// setup creates one project with one claim-mode and one apply-mode
// opportunity. Call it as the owner.
func setup(_ *testing.T, rlm realm) (pid, claimID, applyID int) {
	reset()
	pid = CreateProject(cross(rlm), "Realmkit", "Toolkit", "https://example.com/logo.png", "https://github.com/realmkit, https://realmkit.dev")
	claimID = PublishTask(cross(rlm), pid, "Fix a bug", "Details", "development", "Go, testing ,", "Tests pass", "Open a PR", "100 GNOT", future(), "claim")
	applyID = PublishTask(cross(rlm), pid, "Design the logo", "Details", "design", "figma", "SVG + PNG", "Share a Figma link", "", 0, "apply")
	return
}

func TestFullFlow(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	pid, tid, _ := setup(t, cur)
	uassert.Equal(t, 2, len(projects[pid].Links))
	uassert.Equal(t, "go", tasks[tid].Skills[0])
	uassert.Equal(t, 2, len(tasks[tid].Skills))

	testing.SetRealm(testing.NewUserRealm(alice))
	SetProfile(cross(cur), "alice", "Go developer", "go, rust", "devtools")
	ClaimTask(cross(cur), tid)
	uassert.Equal(t, string(Assigned), string(tasks[tid].Status))
	SubmitWork(cross(cur), tid, ev, "first try")

	// Revision, then approval.
	testing.SetRealm(testing.NewUserRealm(owner))
	Review(cross(cur), tid, "revise", "Add a test")
	uassert.Equal(t, string(Revision), string(tasks[tid].Status))

	testing.SetRealm(testing.NewUserRealm(alice))
	SubmitWork(cross(cur), tid, "https://github.com/org/repo/pull/2", "with tests")

	testing.SetRealm(testing.NewUserRealm(owner))
	Review(cross(cur), tid, "approve", "Great work")

	uassert.Equal(t, string(Approved), string(tasks[tid].Status))
	uassert.Equal(t, 0, tasks[tid].Contribution)
	c := contributions[0]
	uassert.Equal(t, alice, c.Contributor)
	uassert.Equal(t, owner, c.ApprovedBy)
	uassert.Equal(t, "other", c.Evidence[0].Kind) // bare URL
	uassert.Equal(t, "development", c.Category)

	pr, _ := getProfile(alice)
	uassert.Equal(t, "alice", pr.Handle)
	uassert.Equal(t, 1, len(pr.Contributions))
	uassert.Equal(t, 2, pr.Submissions)
	uassert.Equal(t, 1, pr.Revisions)
	uassert.Equal(t, 0, pr.ActiveTasks)
	uassert.Equal(t, 2, len(pr.ProvenSkills))
	uassert.Equal(t, 1, pr.Categories[0].Count)

	js := GetProfile(alice.String())
	uassert.True(t, strings.Contains(js, `"skills":["go","rust"]`), js)
	uassert.True(t, strings.Contains(js, `"provenSkills":{"go":1,"testing":1}`), js)
	uassert.True(t, strings.Contains(js, `"categories":{"development":1}`), js)
	uassert.True(t, strings.Contains(GetTask(tid), `"decision":"revise"`))
	uassert.True(t, strings.Contains(GetContributions(alice.String()), `"approvedBy":"`+owner.String()+`"`))
	uassert.True(t, strings.Contains(Render("c/0"), "Great work"))
	uassert.True(t, strings.Contains(Render("u/"+alice.String()), "Verified contributions: 1"))
}

func TestApplyAndAssign(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	_, claimID, aid := setup(t, cur)

	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "this opportunity takes applications", func() { ClaimTask(cross(cur), aid) })
	uassert.AbortsWithMessage(t, cur, "this opportunity is first come, first served: claim it", func() { Apply(cross(cur), claimID, "") })
	Apply(cross(cur), aid, "I design logos")
	uassert.AbortsWithMessage(t, cur, "you already applied", func() { Apply(cross(cur), aid, "again") })

	testing.SetRealm(testing.NewUserRealm(bob))
	Apply(cross(cur), aid, "Me too")
	uassert.AbortsWithMessage(t, cur, "only a project admin can do that", func() { AssignTask(cross(cur), aid, bob) })

	testing.SetRealm(testing.NewUserRealm(owner))
	uassert.AbortsWithMessage(t, cur, "no pending application from that address", func() { AssignTask(cross(cur), aid, owner) })
	AssignTask(cross(cur), aid, bob)
	uassert.Equal(t, bob, tasks[aid].Contributor)
	uassert.Equal(t, "declined", tasks[aid].Applications[0].Status)
	uassert.Equal(t, "assigned", tasks[aid].Applications[1].Status)
	uassert.True(t, strings.Contains(GetTasks("assigned", -1), `"applicants":0`))
}

func TestRejectReopens(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	_, tid, _ := setup(t, cur)

	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), tid)
	SubmitWork(cross(cur), tid, ev, "")

	testing.SetRealm(testing.NewUserRealm(owner))
	uassert.AbortsWithMessage(t, cur, "feedback is required when asking for changes or rejecting", func() {
		Review(cross(cur), tid, "reject", " ")
	})
	uassert.AbortsWithMessage(t, cur, "decision must be approve, revise or reject", func() {
		Review(cross(cur), tid, "maybe", "x")
	})
	Review(cross(cur), tid, "reject", "Out of scope")
	uassert.Equal(t, string(Open), string(tasks[tid].Status))
	uassert.Equal(t, address(""), tasks[tid].Contributor)
	pr, _ := getProfile(alice)
	uassert.Equal(t, 1, pr.Rejections)
	uassert.Equal(t, 0, pr.ActiveTasks) // the slot is freed
	uassert.Equal(t, 0, len(contributions))

	// Someone else can now take it, and the history keeps the old submission.
	testing.SetRealm(testing.NewUserRealm(bob))
	ClaimTask(cross(cur), tid)
	uassert.Equal(t, 1, len(tasks[tid].Submissions))
}

func TestCannotVerifyOwnWork(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	pid, tid, _ := setup(t, cur)

	// Admins cannot take their own project's opportunities.
	uassert.AbortsWithMessage(t, cur, "project admins cannot take their own project's opportunities", func() {
		ClaimTask(cross(cur), tid)
	})

	// A contributor who becomes admin after claiming still cannot approve themselves.
	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), tid)
	SubmitWork(cross(cur), tid, ev, "")

	testing.SetRealm(testing.NewUserRealm(owner))
	AddAdmin(cross(cur), pid, alice)

	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "you cannot verify your own work", func() {
		Review(cross(cur), tid, "approve", "")
	})
	uassert.Equal(t, 0, len(contributions))
}

func TestAdmins(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	pid, tid, _ := setup(t, cur)
	AddAdmin(cross(cur), pid, admin2)
	uassert.AbortsWithMessage(t, cur, "already an admin", func() { AddAdmin(cross(cur), pid, admin2) })

	// A second admin can publish and review.
	testing.SetRealm(testing.NewUserRealm(admin2))
	PublishTask(cross(cur), pid, "Docs", "", "writing", "docs", "", "", "", 0, "")
	uassert.Equal(t, "claim", tasks[2].Mode) // default mode
	uassert.AbortsWithMessage(t, cur, "only the project owner can manage admins", func() { AddAdmin(cross(cur), pid, bob) })

	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), tid)
	SubmitWork(cross(cur), tid, ev, "")
	uassert.AbortsWithMessage(t, cur, "only a project admin can do that", func() {
		UpdateProject(cross(cur), pid, "x", "", "")
	})

	testing.SetRealm(testing.NewUserRealm(admin2))
	Review(cross(cur), tid, "approve", "")
	uassert.Equal(t, admin2, contributions[0].ApprovedBy)

	testing.SetRealm(testing.NewUserRealm(owner))
	uassert.AbortsWithMessage(t, cur, "the owner cannot be removed", func() { RemoveAdmin(cross(cur), pid, owner) })
	RemoveAdmin(cross(cur), pid, admin2)
	uassert.False(t, projects[pid].IsAdmin(admin2))
}

func TestValidation(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	pid, tid, _ := setup(t, cur)
	uassert.AbortsWithMessage(t, cur, "name must be 1-60 characters", func() { CreateProject(cross(cur), " ", "", "", "") })
	uassert.AbortsWithMessage(t, cur, "links must be http(s) URLs", func() { CreateProject(cross(cur), "x", "", "", "ftp://x") })
	uassert.AbortsWithMessage(t, cur, "unknown category", func() {
		PublishTask(cross(cur), pid, "t", "", "sales", "", "", "", "", 0, "claim")
	})
	uassert.AbortsWithMessage(t, cur, "mode must be claim or apply", func() {
		PublishTask(cross(cur), pid, "t", "", "writing", "", "", "", "", 0, "auction")
	})
	uassert.AbortsWithMessage(t, cur, "deadline must be in the future", func() {
		PublishTask(cross(cur), pid, "t", "", "writing", "", "", "", "", 1, "claim")
	})
	// Categories beyond the MVP set are accepted by the realm.
	PublishTask(cross(cur), pid, "Research report", "", "research", "", "", "", "", 0, "claim")

	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "handle must be 1-32 characters", func() { SetProfile(cross(cur), "", "", "", "") })
	ClaimTask(cross(cur), tid)
	uassert.AbortsWithMessage(t, cur, "add at least one evidence link", func() { SubmitWork(cross(cur), tid, " \n ", "") })
	uassert.AbortsWithMessage(t, cur, "unknown evidence kind", func() { SubmitWork(cross(cur), tid, "video|https://x.io", "") })
	uassert.AbortsWithMessage(t, cur, "evidence must be http(s) links", func() { SubmitWork(cross(cur), tid, "pr|javascript:alert(1)", "") })
	uassert.AbortsWithMessage(t, cur, "opportunity not found", func() { ClaimTask(cross(cur), 99) })
}

func TestActiveTaskLimitAndRelease(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	pid, _, _ := setup(t, cur)
	for i := 0; i < MaxActiveTasks; i++ {
		PublishTask(cross(cur), pid, "extra", "", "writing", "", "", "", "", 0, "claim") // ids 2..4
	}

	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), 0)
	ClaimTask(cross(cur), 2)
	ClaimTask(cross(cur), 3)
	uassert.AbortsWithMessage(t, cur, "too many active tasks: finish or release one first", func() { ClaimTask(cross(cur), 4) })
	ReleaseTask(cross(cur), 0)
	ClaimTask(cross(cur), 4)
	uassert.True(t, strings.Contains(GetContributors(), `"activeTasks":3`))

	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.AbortsWithMessage(t, cur, "only the contributor or a project admin can release it", func() { ReleaseTask(cross(cur), 2) })

	testing.SetRealm(testing.NewUserRealm(owner))
	ReleaseTask(cross(cur), 2)
}

func TestJSONAndRender(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(owner))
	setup(t, cur)
	CreateProject(cross(cur), "Quote \" and \\ and\nnewline", "", "", "")
	uassert.Equal(t, `"Quote \" and \\ and\nnewline"`, str(projects[1].Name))
	uassert.Equal(t, `"\u0001"`, str("\x01"))
	uassert.True(t, strings.HasPrefix(GetProjects(), `[{"id":0,"name":"Realmkit"`))
	uassert.True(t, strings.Contains(GetTasks("", -1), `"mode":"apply"`))
	uassert.False(t, strings.Contains(GetTasks("", -1), `"submissions"`)) // list view stays light
	uassert.Equal(t, "[]", GetContributions(""))

	uassert.True(t, strings.Contains(Render(""), base+"t/0"))
	uassert.True(t, strings.Contains(Render("p/0"), "Admins: "))
	uassert.True(t, strings.Contains(Render("t/0"), "Reward: 100 GNOT"))
	uassert.Equal(t, "# Opportunity not found", Render("t/42"))
	uassert.Equal(t, "# Contribution not found", Render("c/0"))
	uassert.True(t, strings.Contains(Render("u/"+bob.String()), "No activity yet."))
}
