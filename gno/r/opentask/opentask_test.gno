package opentask

import (
	"strings"
	"testing"
	"time"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
)

var (
	maintainer = testutils.TestAddress("maintainer")
	alice      = testutils.TestAddress("alice")
	bob        = testutils.TestAddress("bob")
)

func reset() {
	projects = nil
	tasks = nil
	profiles = avl.NewTree()
}

func future() int64 { return time.Now().Unix() + 7*86400 }

// setup creates one project with one open task. Call it as the maintainer:
// testing.SetRealm only applies in the test function's own frame.
func setup(_ *testing.T, rlm realm) (int, int) {
	reset()
	pid := CreateProject(cross(rlm), "gno-core", "The Gno VM", "https://github.com/gnolang/gno")
	tid := PublishTask(cross(rlm), pid, "Fix a bug", "Details", "Go, testing ,", "100 GNOT", future())
	return pid, tid
}

func TestFullFlow(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(maintainer))
	pid, tid := setup(t, cur)
	uassert.Equal(t, 0, pid)
	uassert.Equal(t, 0, tid)
	uassert.Equal(t, 2, len(tasks[tid].Skills))
	uassert.Equal(t, "go", tasks[tid].Skills[0])

	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), tid)
	uassert.Equal(t, string(Claimed), string(tasks[tid].Status))
	uassert.Equal(t, alice, tasks[tid].Contributor)

	SubmitWork(cross(cur), tid, "https://github.com/gnolang/gno/pull/1")
	uassert.Equal(t, string(Submitted), string(tasks[tid].Status))

	// Rejected, then resubmitted and accepted.
	testing.SetRealm(testing.NewUserRealm(maintainer))
	Review(cross(cur), tid, false, "needs tests")
	uassert.Equal(t, string(Rejected), string(tasks[tid].Status))

	testing.SetRealm(testing.NewUserRealm(alice))
	SubmitWork(cross(cur), tid, "https://github.com/gnolang/gno/pull/2")

	testing.SetRealm(testing.NewUserRealm(maintainer))
	Review(cross(cur), tid, true, "great")
	Endorse(cross(cur), tid, "Careful, thorough work.")

	pr, ok := getProfile(alice)
	uassert.True(t, ok)
	uassert.Equal(t, 1, pr.Accepted)
	uassert.Equal(t, 2, pr.Submissions)
	uassert.Equal(t, 1, pr.Rejected)
	uassert.Equal(t, 0, pr.ActiveClaims)
	uassert.Equal(t, 1, len(pr.Projects))
	uassert.Equal(t, 2, len(pr.Skills))
	uassert.Equal(t, 1, len(pr.Endorsements))
	uassert.Equal(t, tid, pr.AcceptedTasks[0])

	// The JSON and Render views reflect the same record.
	js := GetProfile(alice.String())
	uassert.True(t, strings.Contains(js, `"accepted":1`), js)
	uassert.True(t, strings.Contains(js, `"skills":{"go":1,"testing":1}`), js)
	uassert.True(t, strings.Contains(GetTask(tid), `"status":"accepted"`))
	uassert.True(t, strings.Contains(Render("u/"+alice.String()), "Accepted contributions: 1"))
	uassert.True(t, strings.Contains(Render("t/0"), "Careful") == false) // endorsement shows on profile, not task
	uassert.True(t, strings.Contains(Render("u/"+alice.String()), "Careful, thorough work."))
}

func TestPermissions(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(maintainer))
	pid, tid := setup(t, cur)

	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "only the maintainer can publish tasks", func() {
		PublishTask(cross(cur), pid, "x", "", "", "", 0)
	})

	testing.SetRealm(testing.NewUserRealm(maintainer))
	uassert.AbortsWithMessage(t, cur, "maintainers cannot claim their own tasks", func() {
		ClaimTask(cross(cur), tid)
	})

	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), tid)

	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.AbortsWithMessage(t, cur, "task is not open", func() { ClaimTask(cross(cur), tid) })
	uassert.AbortsWithMessage(t, cur, "only the assigned contributor can submit", func() {
		SubmitWork(cross(cur), tid, "https://x")
	})

	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "only the maintainer can review", func() {
		Review(cross(cur), tid, true, "")
	})

	testing.SetRealm(testing.NewUserRealm(maintainer))
	uassert.AbortsWithMessage(t, cur, "nothing to review", func() { Review(cross(cur), tid, true, "") })
	uassert.AbortsWithMessage(t, cur, "only accepted work can be endorsed", func() { Endorse(cross(cur), tid, "hi") })
}

func TestValidation(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(maintainer))
	pid, _ := setup(t, cur)
	testing.SetRealm(testing.NewUserRealm(maintainer))
	uassert.AbortsWithMessage(t, cur, "name required", func() { CreateProject(cross(cur), "  ", "", "") })
	uassert.AbortsWithMessage(t, cur, "title required", func() { PublishTask(cross(cur), pid, "", "", "", "", 0) })
	uassert.AbortsWithMessage(t, cur, "deadline must be in the future", func() {
		PublishTask(cross(cur), pid, "t", "", "", "", 1)
	})
	uassert.AbortsWithMessage(t, cur, "project not found", func() { PublishTask(cross(cur), 9, "t", "", "", "", 0) })
	uassert.AbortsWithMessage(t, cur, "task not found", func() { ClaimTask(cross(cur), 9) })
}

func TestClaimLimitAndRelease(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(maintainer))
	pid, _ := setup(t, cur) // task 0
	testing.SetRealm(testing.NewUserRealm(maintainer))
	for i := 0; i < MaxActiveClaims; i++ {
		PublishTask(cross(cur), pid, "extra", "", "", "", 0) // tasks 1..3
	}

	testing.SetRealm(testing.NewUserRealm(alice))
	for i := 0; i < MaxActiveClaims; i++ {
		ClaimTask(cross(cur), i)
	}
	uassert.AbortsWithMessage(t, cur, "too many active claims: finish or release one first", func() {
		ClaimTask(cross(cur), MaxActiveClaims)
	})

	ReleaseTask(cross(cur), 0)
	uassert.Equal(t, string(Open), string(tasks[0].Status))
	uassert.Equal(t, address(""), tasks[0].Contributor)
	ClaimTask(cross(cur), MaxActiveClaims) // a slot is free again
	uassert.True(t, strings.Contains(GetContributors(), `"activeClaims":3`), "claimers are listed before they submit")

	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.AbortsWithMessage(t, cur, "only the contributor or maintainer can release a task", func() {
		ReleaseTask(cross(cur), 1)
	})
	testing.SetRealm(testing.NewUserRealm(maintainer))
	ReleaseTask(cross(cur), 1) // maintainer can free a stalled task
}

func TestEndorseOnce(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(maintainer))
	_, tid := setup(t, cur)
	testing.SetRealm(testing.NewUserRealm(alice))
	ClaimTask(cross(cur), tid)
	SubmitWork(cross(cur), tid, "https://x")
	testing.SetRealm(testing.NewUserRealm(maintainer))
	Review(cross(cur), tid, true, "ok")
	uassert.AbortsWithMessage(t, cur, "note must be 1-280 characters", func() { Endorse(cross(cur), tid, " ") })
	Endorse(cross(cur), tid, "Nice")
	uassert.AbortsWithMessage(t, cur, "already endorsed", func() { Endorse(cross(cur), tid, "Again") })
}

func TestJSONEscaping(cur realm, t *testing.T) {
	reset()
	testing.SetRealm(testing.NewUserRealm(maintainer))
	CreateProject(cross(cur), "Quote \" and \\ and\nnewline", "", "")
	uassert.Equal(t, `"Quote \" and \\ and\nnewline"`, str(projects[0].Name))
	uassert.Equal(t, `"\u0001"`, str("\x01"))
	uassert.True(t, strings.HasPrefix(GetProjects(), `[{"id":0,"name":"Quote`))
	uassert.Equal(t, "[]", GetTasks("", -1))
}

func TestRenderPaths(cur realm, t *testing.T) {
	testing.SetRealm(testing.NewUserRealm(maintainer))
	setup(t, cur)
	uassert.True(t, strings.Contains(Render(""), base+"t/0"))
	uassert.True(t, strings.Contains(Render("p/0"), "Fix a bug"))
	uassert.True(t, strings.Contains(Render("t/0"), "Reward: 100 GNOT"))
	uassert.Equal(t, "# Task not found", Render("t/42"))
	uassert.Equal(t, "# Project not found", Render("p/x"))
	uassert.True(t, strings.Contains(Render("u/"+bob.String()), "No submissions yet."))
}
