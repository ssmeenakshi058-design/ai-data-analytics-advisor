import type { DatasetProfile, GeminiAdvisorReport } from '../types/analytics';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildExecutiveHtmlReport(
  profile: DatasetProfile,
  advisor: GeminiAdvisorReport | null
): string {
  const generatedDate = new Date().toLocaleString('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const columnRowsHtml = profile.columns
    .map((c) => {
      const statsText = c.numericStats
        ? `Mean ${c.numericStats.mean.toLocaleString()} · Median ${c.numericStats.median.toLocaleString()} · SD ${c.numericStats.stdDev.toLocaleString()} · Outliers ${c.numericStats.outlierCount}`
        : c.dateStats
          ? `${c.dateStats.earliest} to ${c.dateStats.latest} (${c.dateStats.spanDays} days)`
          : c.textStats
            ? `Avg ${c.textStats.avgLength} chars · Avg ${c.textStats.avgWordCount} words`
            : c.topCategories?.[0]
              ? `Mode: ${c.topCategories[0].value} (${c.topCategories[0].percentage}%)`
              : '—';

      return `
        <tr>
          <td><strong>${escapeHtml(c.name)}</strong></td>
          <td>${escapeHtml(c.dataType)}</td>
          <td class="num">${c.missingCount.toLocaleString()} (${c.missingPercentage}%)</td>
          <td class="num">${c.uniqueCount.toLocaleString()} (${c.uniquePercentage}%)</td>
          <td>${escapeHtml(statsText)}</td>
        </tr>
      `;
    })
    .join('');

  const qualityHtml =
    profile.qualityIssues.length === 0
      ? '<p>No critical or warning-level structural data quality issues were detected during full-dataset profiling.</p>'
      : profile.qualityIssues
          .map(
            (q) => `
          <div class="block">
            <div class="meta">${escapeHtml(q.severity)} · ${escapeHtml(q.category)} · ${escapeHtml(q.metric)}</div>
            <h4>${escapeHtml(q.title)}</h4>
            <p>${escapeHtml(q.description)}</p>
            <p class="small"><strong>Affected columns:</strong> ${escapeHtml(q.affectedColumns.join(', '))}</p>
          </div>
        `
          )
          .join('');

  const geminiSectionsHtml = advisor
    ? `
      <section>
        <h2>Executive Advisory Summary (Powered by Gemini)</h2>
        <p><strong>Domain Summary:</strong> ${escapeHtml(advisor.datasetDomainSummary)}</p>
        <p>${escapeHtml(advisor.executiveOverview)}</p>
        <p><strong>Readiness Assessment:</strong> ${escapeHtml(advisor.readinessAssessment)}</p>
      </section>

      <section>
        <h2>Data Preprocessing Recommendations</h2>
        ${advisor.preprocessingRecommendations
          .map(
            (p) => `
          <div class="block">
            <div class="meta">${escapeHtml(p.area)} · Priority: ${escapeHtml(p.priority)}</div>
            <h4>${escapeHtml(p.technique)}</h4>
            <p>${escapeHtml(p.rationale)}</p>
            <p class="small"><strong>Target columns:</strong> ${escapeHtml(p.targetColumns.join(', '))}</p>
            <p class="small"><strong>Implementation note:</strong> ${escapeHtml(p.implementationNote)}</p>
          </div>
        `
          )
          .join('')}
      </section>

      <section>
        <h2>Analytical Objectives & Ranked ML Algorithm Recommendations</h2>
        ${advisor.analyticalObjectives
          .map(
            (obj) => `
          <div class="block">
            <div class="meta">${escapeHtml(obj.learningParadigm)} · Target: ${escapeHtml(obj.targetVariable)}</div>
            <h3>${escapeHtml(obj.title)}</h3>
            <p>${escapeHtml(obj.relevanceExplanation)}</p>
            <p class="small"><strong>Input Variables:</strong> ${escapeHtml(obj.inputVariables.join(', '))}</p>
            <p class="small"><strong>Business Value:</strong> ${escapeHtml(obj.businessValue)}</p>
            <table>
              <thead>
                <tr>
                  <th>Rank</th>
                  <th>Algorithm</th>
                  <th>Justification & Suitability</th>
                  <th>Advantages</th>
                  <th>Limitations</th>
                </tr>
              </thead>
              <tbody>
                ${obj.algorithms
                  .map(
                    (alg) => `
                  <tr class="${alg.isBest ? 'best-row' : ''}">
                    <td class="num">#${alg.rank}${alg.isBest ? ' (Best)' : ''}</td>
                    <td><strong>${escapeHtml(alg.algorithmName)}</strong><br/><span class="small">${escapeHtml(alg.family)}</span></td>
                    <td>${escapeHtml(alg.justification)}</td>
                    <td>${escapeHtml(alg.advantages.join('; '))}</td>
                    <td>${escapeHtml(alg.limitations.join('; '))}</td>
                  </tr>
                `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        `
          )
          .join('')}
      </section>

      <section>
        <h2>Recommended Statistical & Analytical Techniques</h2>
        ${advisor.statisticalRecommendations
          .map(
            (s) => `
          <div class="block">
            <div class="meta">${escapeHtml(s.category)}</div>
            <h4>${escapeHtml(s.techniqueName)}</h4>
            <p><strong>Purpose:</strong> ${escapeHtml(s.purpose)}</p>
            <p><strong>Expected Outcomes:</strong> ${escapeHtml(s.expectedOutcomes)}</p>
            <p class="small"><strong>Columns:</strong> ${escapeHtml(s.applicableColumns.join(', '))} · <strong>Notes:</strong> ${escapeHtml(s.assumptionsOrNotes)}</p>
          </div>
        `
          )
          .join('')}
      </section>

      <section>
        <h2>Business Insights & Strategic Recommendations</h2>
        ${advisor.businessInsights.applications
          .map(
            (app) => `
          <div class="block">
            <div class="meta">${escapeHtml(app.department)}</div>
            <h4>${escapeHtml(app.title)}</h4>
            <p>${escapeHtml(app.description)}</p>
            <p class="small"><strong>Actionable Steps:</strong> ${escapeHtml(app.actionableSteps.join(' | '))}</p>
            <p class="small"><strong>Expected Outcome:</strong> ${escapeHtml(app.expectedOutcome)}</p>
          </div>
        `
          )
          .join('')}
        <h3>Key Actionable Recommendations</h3>
        <ul>${advisor.businessInsights.actionableRecommendations.map((r) => `<li>${escapeHtml(r)}</li>`).join('')}</ul>
        <h3>Expected Outcomes</h3>
        <ul>${advisor.businessInsights.expectedOutcomes.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>
        <h3>Limitations & Risks</h3>
        <ul>${advisor.businessInsights.limitationsAndRisks.map((l) => `<li>${escapeHtml(l)}</li>`).join('')}</ul>
      </section>
    `
    : '<section><h2>Gemini AI Advisory</h2><p>AI recommendations were not attached to this export.</p></section>';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Analytics Advisory Report — ${escapeHtml(profile.fileName)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0F2942; background: #FFFFFF; margin: 0; padding: 40px; line-height: 1.6; }
    .container { max-width: 980px; margin: 0 auto; }
    header { border-bottom: 2px solid #0B1F3A; padding-bottom: 18px; margin-bottom: 28px; }
    h1 { color: #0B1F3A; margin: 0 0 6px; font-size: 26px; }
    h2 { color: #0B1F3A; border-bottom: 1px solid #E2E8F0; padding-bottom: 6px; margin-top: 32px; font-size: 19px; }
    h3 { color: #0F2942; margin: 14px 0 6px; font-size: 16px; }
    h4 { color: #0B1F3A; margin: 4px 0 6px; font-size: 15px; }
    .meta { font-size: 12px; color: #0D9488; font-weight: 600; margin-bottom: 4px; }
    .small { font-size: 13px; color: #475569; }
    .kpi-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 14px; margin: 18px 0 26px; }
    .kpi { border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px; background: #F8FAFC; }
    .kpi-label { font-size: 12px; color: #64748B; }
    .kpi-val { font-size: 22px; font-weight: 700; color: #0B1F3A; font-variant-numeric: tabular-nums; margin-top: 4px; }
    .block { border: 1px solid #E2E8F0; border-radius: 8px; padding: 14px 16px; margin-bottom: 14px; background: #FFFFFF; }
    table { width: 100%; border-collapse: collapse; margin-top: 12px; font-size: 13px; }
    th, td { border: 1px solid #E2E8F0; padding: 8px 10px; text-align: left; vertical-align: top; }
    th { background: #F1F5F9; color: #0B1F3A; font-weight: 600; }
    .num { text-align: right; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .best-row { background: #F0FDFA; }
    footer { margin-top: 40px; padding-top: 14px; border-top: 1px solid #E2E8F0; font-size: 12px; color: #64748B; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <div class="meta">AI-Powered Data Analytics Advisor · Powered by Gemini</div>
      <h1>Executive Data Analytics Advisory Report</h1>
      <div class="small">Dataset: <strong>${escapeHtml(profile.fileName)}</strong>${profile.sheetName ? ` (Sheet: ${escapeHtml(profile.sheetName)})` : ''} · Format: ${escapeHtml(profile.fileFormat)} · Generated: ${escapeHtml(generatedDate)}</div>
    </header>

    <div class="kpi-grid">
      <div class="kpi"><div class="kpi-label">Total Rows</div><div class="kpi-val">${profile.rowCount.toLocaleString()}</div></div>
      <div class="kpi"><div class="kpi-label">Total Columns</div><div class="kpi-val">${profile.columnCount.toLocaleString()}</div></div>
      <div class="kpi"><div class="kpi-label">Data Completeness</div><div class="kpi-val">${profile.completenessPercentage}%</div></div>
      <div class="kpi"><div class="kpi-label">Duplicate Rows</div><div class="kpi-val">${profile.duplicateRowCount.toLocaleString()}</div></div>
    </div>

    <section>
      <h2>Full-Dataset Column Profiling</h2>
      <table>
        <thead>
          <tr>
            <th>Column</th>
            <th>Detected Type</th>
            <th class="num">Missing</th>
            <th class="num">Unique</th>
            <th>Descriptive Summary</th>
          </tr>
        </thead>
        <tbody>${columnRowsHtml}</tbody>
      </table>
    </section>

    <section>
      <h2>Automated Data Quality Report</h2>
      ${qualityHtml}
    </section>

    ${geminiSectionsHtml}

    <footer>
      Generated by AI-Powered Data Analytics Advisor · Powered by Google Gemini · Note: This report provides analytical profiling and algorithmic recommendations without executing model training.
    </footer>
  </div>
</body>
</html>`;
}

export function triggerHtmlReportDownload(
  profile: DatasetProfile,
  advisor: GeminiAdvisorReport | null
): void {
  const html = buildExecutiveHtmlReport(profile, advisor);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const baseName = profile.fileName.replace(/\.[^/.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_');
  const link = document.createElement('a');
  link.href = url;
  link.download = `${baseName}_Analytics_Advisory_Report.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
