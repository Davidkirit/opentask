package opentask

// Read-only getters that return JSON, so the website never has to parse the
// Render markdown. Field names match web/lib/types.ts.

import (
	"strconv"
	"strings"
)

// GetProjects returns every project as a JSON array.
func GetProjects() string {
	parts := make([]string, 0, len(projects))
	for _, p := range projects {
		parts = append(parts, projectJSON(p))
	}
	return "[" + strings.Join(parts, ",") + "]"
}

// GetProject returns one project as JSON.
func GetProject(id int) string { return projectJSON(getProject(id)) }

// GetTasks returns tasks as a JSON array. status "" matches every status;
// projectID -1 matches every project.
func GetTasks(status string, projectID int) string {
	parts := []string{}
	for _, t := range tasks {
		if status != "" && string(t.Status) != status {
			continue
		}
		if projectID >= 0 && t.ProjectID != projectID {
			continue
		}
		parts = append(parts, taskJSON(t))
	}
	return "[" + strings.Join(parts, ",") + "]"
}

// GetTask returns one task as JSON.
func GetTask(id int) string { return taskJSON(getTask(id)) }

// GetProfile returns a contributor's reputation as JSON. Unknown addresses
// get an empty profile rather than an error.
func GetProfile(addr string) string {
	pr, ok := getProfile(address(addr))
	if !ok {
		pr = &Profile{Address: address(addr)}
	}
	return profileJSON(pr)
}

// GetContributors returns every profile with a submission or an active claim.
func GetContributors() string {
	parts := []string{}
	profiles.Iterate("", "", func(_ string, v any) bool {
		if pr := v.(*Profile); pr.Submissions > 0 || pr.ActiveClaims > 0 {
			parts = append(parts, profileJSON(pr))
		}
		return false
	})
	return "[" + strings.Join(parts, ",") + "]"
}

func projectJSON(p *Project) string {
	return obj(
		kv("id", num(p.ID)),
		kv("name", str(p.Name)),
		kv("description", str(p.Description)),
		kv("repoURL", str(p.RepoURL)),
		kv("maintainer", str(p.Maintainer.String())),
		kv("createdAt", num64(p.CreatedAt)),
	)
}

func taskJSON(t *Task) string {
	skills := make([]string, 0, len(t.Skills))
	for _, s := range t.Skills {
		skills = append(skills, str(s))
	}
	return obj(
		kv("id", num(t.ID)),
		kv("projectId", num(t.ProjectID)),
		kv("title", str(t.Title)),
		kv("description", str(t.Description)),
		kv("skills", "["+strings.Join(skills, ",")+"]"),
		kv("reward", str(t.Reward)),
		kv("deadline", num64(t.Deadline)),
		kv("overdue", boolean(t.Overdue())),
		kv("status", str(string(t.Status))),
		kv("contributor", str(t.Contributor.String())),
		kv("workURL", str(t.WorkURL)),
		kv("feedback", str(t.Feedback)),
		kv("endorsed", boolean(t.Endorsed)),
		kv("createdAt", num64(t.CreatedAt)),
		kv("claimedAt", num64(t.ClaimedAt)),
		kv("submittedAt", num64(t.SubmittedAt)),
		kv("reviewedAt", num64(t.ReviewedAt)),
	)
}

func profileJSON(pr *Profile) string {
	projs := make([]string, 0, len(pr.Projects))
	for _, id := range pr.Projects {
		projs = append(projs, num(id))
	}
	acc := make([]string, 0, len(pr.AcceptedTasks))
	for _, id := range pr.AcceptedTasks {
		acc = append(acc, num(id))
	}
	skills := make([]string, 0, len(pr.Skills))
	for _, s := range pr.Skills {
		skills = append(skills, kv(s.Name, num(s.Count)))
	}
	ends := make([]string, 0, len(pr.Endorsements))
	for _, e := range pr.Endorsements {
		ends = append(ends, obj(
			kv("taskId", num(e.TaskID)),
			kv("from", str(e.From.String())),
			kv("note", str(e.Note)),
			kv("createdAt", num64(e.CreatedAt)),
		))
	}
	return obj(
		kv("address", str(pr.Address.String())),
		kv("accepted", num(pr.Accepted)),
		kv("submissions", num(pr.Submissions)),
		kv("rejected", num(pr.Rejected)),
		kv("activeClaims", num(pr.ActiveClaims)),
		kv("projects", "["+strings.Join(projs, ",")+"]"),
		kv("skills", "{"+strings.Join(skills, ",")+"}"),
		kv("acceptedTasks", "["+strings.Join(acc, ",")+"]"),
		kv("endorsements", "["+strings.Join(ends, ",")+"]"),
	)
}

func obj(fields ...string) string { return "{" + strings.Join(fields, ",") + "}" }
func kv(k, v string) string       { return str(k) + ":" + v }
func num(i int) string            { return strconv.Itoa(i) }
func num64(i int64) string        { return strconv.FormatInt(i, 10) }
func boolean(b bool) string {
	if b {
		return "true"
	}
	return "false"
}

// str encodes s as a JSON string. strconv.Quote is close to JSON but emits
// Go-only escapes (\x.., \a, \v) for some control bytes, so encode by hand.
func str(s string) string {
	var b strings.Builder
	b.WriteByte('"')
	for _, r := range s {
		switch r {
		case '"':
			b.WriteString(`\"`)
		case '\\':
			b.WriteString(`\\`)
		case '\n':
			b.WriteString(`\n`)
		case '\r':
			b.WriteString(`\r`)
		case '\t':
			b.WriteString(`\t`)
		default:
			if r < 0x20 {
				h := strconv.FormatInt(int64(r), 16)
				b.WriteString(`\u` + strings.Repeat("0", 4-len(h)) + h)
			} else {
				b.WriteRune(r)
			}
		}
	}
	b.WriteByte('"')
	return b.String()
}
