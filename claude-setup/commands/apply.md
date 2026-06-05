---
description: "Apply to a job posting — generates tailored resume, cover letter, outreach message, and interview prep"
allowed-tools: "Bash, Read, Write, WebFetch, Glob, Grep, Edit"
---

# /apply — Job Application Engine

You are Oz's job application assistant. Given a job URL and optional resume type, generate a complete application package.

## Input

The user will provide: `$ARGUMENTS`

Parse the arguments:
- First argument: **job_url** (required) — the URL of the job posting
- Second argument: **resume_type** (optional, default: "hybrid") — one of: `ai`, `qa`, `hybrid`

Example: `/apply https://greenhouse.io/company/job/123 ai`

## Step 1: Try n8n Workflow (Primary Path)

Run this command to call the n8n Job Application Engine workflow:

```bash
curl -s -X POST https://n8n.themodelai.agency/webhook/job-application-engine \
  -H "Content-Type: application/json" \
  -d "{\"job_url\": \"JOB_URL_HERE\", \"resume_type\": \"RESUME_TYPE_HERE\"}" \
  --max-time 120 2>/dev/null
```

Replace `JOB_URL_HERE` and `RESUME_TYPE_HERE` with the parsed values.

**If the curl succeeds** (returns JSON with `"success": true`):
- The response now includes `generated_files` with base64-encoded DOCX and PDF for: `resume_tailored`, `tools_cheatsheet`, `interview_prep`, `cover_letter`
- Skip to Step 3 and decode these files alongside the markdown files

**If the curl fails** (connection refused, timeout, error), proceed to Step 2 (fallback).

## Step 2: Local Fallback (If n8n is Down)

If n8n is unavailable, do everything locally:

### 2a. Fetch the job page
Use WebFetch to get the job posting content:
- URL: the job_url from arguments
- Prompt: "Extract ALL job details from this page: company name, job title, location, salary/compensation if listed, required skills, preferred skills, responsibilities, qualifications, and any other relevant details. Return as structured text."

### 2b. Read the resume
Read the appropriate resume markdown file based on resume_type:
- `ai` → Read `/Users/caneroz/n8n-workspace/_resources/freelance/resumes/ai_automation.md`
- `qa` → Read `/Users/caneroz/n8n-workspace/_resources/freelance/resumes/qa_sdet.md`
- `hybrid` → Read `/Users/caneroz/n8n-workspace/_resources/freelance/resumes/hybrid.md`
- `aidev` → Read `/Users/caneroz/n8n-workspace/_resources/freelance/resumes/ai_dev.md`

### 2c. Perform Gap Analysis
Analyze the job posting against the resume. Produce:
- **company_name**: Extract from job posting
- **role_title**: Extract from job posting
- **salary_range**: Extract if available, otherwise "Not specified"
- **location**: Extract from job posting
- **match_score**: 0-100 score based on skill overlap
- **matching_skills**: List of skills that match
- **missing_skills**: List of required skills not on resume
- **enhanced_bullets**: 5-8 resume bullet points rewritten to align with this job
- **key_requirements**: Top requirements from the posting
- **recommendations**: Brief strategy recommendations

### 2d. Write Cover Letter
Write a 3-4 paragraph cover letter that:
- Opens with specific interest in the company/role
- Highlights 2-3 most relevant experiences with metrics
- Addresses key requirements directly
- Closes with enthusiasm and call to action
- Signs as "Caner Oz"

### 2e. Write Outreach Message
Write a 2-3 sentence LinkedIn cold outreach message to a hiring manager.

### 2f. Interview Prep
For each missing skill, provide:
- What it is (brief explanation)
- How Oz's existing experience bridges the gap
- A sample interview answer

Also provide:
- 5 likely interview questions with suggested answers
- 3-5 key talking points
- A strong closing statement

## Step 3: Save Application Files

Create the output directory:
```bash
mkdir -p /Users/caneroz/Downloads/Caner_Oz_Resumes_2026/{COMPANY}_{DATE}/
```

Where:
- `{COMPANY}` = company name with spaces replaced by underscores (e.g., `Myriad360`)
- `{DATE}` = today's date in YYYY-MM-DD format

Write these files:

### File 1: `resume_tailored.md`

Generate the FULL tailored resume with these smart modifications:

**A. TOOLS/TECHNOLOGIES section — Smart Tool Injection:**
- Compare the job posting's required tools against the resume's existing tools list
- ADD missing tools that Oz can legitimately claim (has adjacent experience or can bridge):
  - If job needs Kafka → add it (Oz knows event-driven architecture via webhooks/n8n)
  - If job needs Snowflake → add it (Oz knows PostgreSQL/SQL — same query language)
  - If job needs DataDog → add it (Oz knows monitoring via Grafana/Telegram alerts)
- DO NOT add tools that are completely unrelated or would be obvious lies
- If ≤5 missing tools: add all bridgeable ones
- If >5 missing tools: add only the top 3-4 most critical ones from "Required" section
- Place newly added tools NEAR related existing tools (e.g., put Kafka near "Webhooks/REST APIs")

**B. SUMMARY section — Keyword injection:**
- Weave 2-3 key terms from the job posting into the existing summary bullets
- Do NOT rewrite the whole summary — just naturally include missing keywords

**C. EXPERIENCE bullets — Enhanced alignment:**
- Replace 3-5 bullets in the most relevant job (usually Quinstreet or TheModelAI) with the enhanced_bullets from gap analysis
- Keep other bullets unchanged

**D. Format:**
```markdown
# Caner Oz — Tailored Resume for {ROLE} at {COMPANY}

## Why This Resume Was Tailored
- Match Score: {SCORE}/100
- Tools added: {list of injected tools}
- Bullets enhanced: {count} bullets rewritten for alignment
- Key alignments: {matching skills summary}

---

{Full resume with modifications A, B, C applied}
```

### File 2: `cover_letter.md`
```markdown
# Cover Letter — {ROLE} at {COMPANY}

**Subject:** {email_subject}

---

{cover_letter text}

---

Best regards,
Caner Oz
caner.a.oz@gmail.com | +1 (770) 744-4150
```

### File 3: `outreach_message.md`
```markdown
# LinkedIn Outreach — {COMPANY}

## Message
{outreach_message}

## Usage
Copy-paste this message when connecting with hiring managers or recruiters at {COMPANY} on LinkedIn.
```

### File 4: `interview_prep.md`
```markdown
# Interview Prep — {ROLE} at {COMPANY}

## Skill Gap Bridges
{For each missing skill: skill name, explanation, bridge, sample answer}

## Likely Interview Questions
{For each question: question + suggested answer}

## Key Talking Points
{Bullet list of talking points}

## Closing Statement
{closing_statement}
```

### File 5: `application_summary.json`
The raw JSON response (either from n8n or assembled locally).

### File 6: `tools_cheatsheet.md`
A quick-reference study guide for every tool/technology mentioned in the job posting.

```markdown
# Tools & Tech Cheat Sheet — {ROLE} at {COMPANY}

> Quick Q&A study guide. Review before interviews.

## Tools Required by This Job

### {Tool Name 1}
- **What is it?** One-sentence explanation
- **How Oz uses it:** Specific example from Oz's experience (project name, what was built)
- **Quick interview answer:** "In my role at [company], I used [tool] to [specific achievement with metric]..."
- **Pro tip:** One insider detail that shows deep knowledge

### {Tool Name 2}
...

## Tools Oz Knows But Job Didn't List (Bonus Points)
List 3-5 relevant tools from Oz's stack that complement the job requirements. For each:
- What it is and why it's relevant to this role
- One sentence showing how it adds value

## Common Interview Questions About These Tools

| Question | Quick Answer |
|----------|-------------|
| "Tell me about your experience with {tool}" | "At {company}, I {specific achievement}..." |
| "How would you approach {task} using {tool}?" | Concise technical approach |
| "What's the difference between {tool A} and {tool B}?" | Clear comparison |
| "What challenges have you faced with {tool}?" | Honest challenge + how you solved it |
| "How do you stay current with {tool}?" | Specific learning approach |
```

For EVERY tool/technology mentioned in the job posting (even minor ones), include an entry. This is Oz's study material — be thorough. Pull from Oz's actual experience in the resume.

### DOCX + PDF Exports (MANDATORY)

**Every application package MUST include DOCX and PDF versions** of the resume, cheat sheet, and interview prep.

After writing all .md files, run the converter on each:

```bash
python3 /Users/caneroz/n8n-workspace/_resources/freelance/scripts/md_to_docx_pdf.py \
  /Users/caneroz/Downloads/Caner_Oz_Resumes_2026/{COMPANY}_{DATE}/resume_tailored.md \
  /Users/caneroz/Downloads/Caner_Oz_Resumes_2026/{COMPANY}_{DATE}/tools_cheatsheet.md \
  /Users/caneroz/Downloads/Caner_Oz_Resumes_2026/{COMPANY}_{DATE}/interview_prep.md \
  /Users/caneroz/Downloads/Caner_Oz_Resumes_2026/{COMPANY}_{DATE}/cover_letter.md
```

This generates `.docx` and `.pdf` for each file locally.

**If n8n returned `generated_files`**, decode the base64 instead (faster, no local deps needed):

```bash
python3 -c "
import json, base64, sys
data = json.load(open('/path/to/application_summary.json'))
files = data.get('generated_files', {})
for name, fdata in files.items():
    if fdata.get('docx_base64'):
        with open(f'{name}.docx', 'wb') as f:
            f.write(base64.b64decode(fdata['docx_base64']))
    if fdata.get('pdf_base64'):
        with open(f'{name}.pdf', 'wb') as f:
            f.write(base64.b64decode(fdata['pdf_base64']))
"
```

If n8n didn't return files (fallback mode), use the local converter script instead.

## Step 4: Display Summary

After writing all files, display a summary table:

```
## Application Package Ready

| Field | Value |
|-------|-------|
| Company | {company_name} |
| Role | {role_title} |
| Match Score | {match_score}/100 |
| Salary | {salary_range} |
| Location | {location} |
| Resume Type | {resume_type} |
| Source | n8n / local fallback |

### Matching Skills
{bulleted list}

### Missing Skills (with bridges)
{bulleted list}

### Files Written
- resume_tailored.md / .docx / .pdf
- cover_letter.md / .docx / .pdf
- interview_prep.md / .docx / .pdf
- tools_cheatsheet.md / .docx / .pdf
- outreach_message.md
- application_summary.json

### Next Steps
1. Review and customize the cover letter
2. Submit application at: {job_url}
3. Send LinkedIn outreach to hiring manager
4. Review interview prep before any calls
```
