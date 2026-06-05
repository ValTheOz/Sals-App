---
description: "PDF/Book/Article summarizer with actionable insights"
allowed-tools: Bash, Read, WebFetch
user-invocable: true
---

# /booksum — PDF/Book/Article Summarizer

Summarize a PDF, book, or web article into actionable insights.

**Input:** `$ARGUMENTS`

## Steps

1. **Determine input type**:
   - If argument starts with `http://` or `https://` → it's a URL
   - If argument ends with `.pdf` → it's a local PDF file
   - Otherwise → treat as a local file path

2. **Extract content**:
   - **URL**: Use the `WebFetch` tool with prompt "Extract the full article text, preserving structure and headings"
   - **Local PDF**: Use the `Read` tool with the file path
   - **Local file**: Use the `Read` tool

3. **Generate summary** with the following structure:

## Output Format

### Executive Summary
2-3 paragraphs covering the main thesis, key arguments, and conclusions.

### Key Takeaways (5-10)
Numbered list of the most important insights. Each should be a complete, actionable statement.

### Chapter/Section Breakdown
For each major section:
- **Section title**
- 2-3 sentence summary
- Notable quotes or data points

### Actionable Insights for Oz
Specific ways Oz can apply these insights to:
- AI automation work
- n8n pipeline development
- Freelance business
- Project portfolio

### Glowmancer Content Hooks
3-5 potential X/Twitter post angles based on the content:
- Industry takes
- Contrarian views
- "Here's what most people miss about..."
- Data-backed insights

## Notes
- Keep the summary scannable with headers, bold, and bullet points
- Prioritize actionable over theoretical
- If content is behind a paywall, note that and summarize what's available
- For long books (>50 pages), focus on the most impactful chapters
