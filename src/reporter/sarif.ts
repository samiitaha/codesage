import { CodeReview, Issue } from '../types/schemas.js';

export function toSarif(reviews: CodeReview[]) {
  const sarifRuns = reviews.map((review) => {
    return {
      tool: {
        driver: {
          name: 'CodeSage',
          version: '1.0.0',
          informationUri: 'https://github.com/codesage/codesage',
          rules: review.issues.map((i) => ({
            id: i.rule,
            name: i.rule,
            shortDescription: { text: i.description },
            properties: {
              category: i.category,
              severity: i.severity
            }
          }))
        }
      },
      results: review.issues.map((i) => ({
        ruleId: i.rule,
        level: i.severity === 'critical' || i.severity === 'high' ? 'error' : i.severity === 'medium' ? 'warning' : 'note',
        message: { text: `${i.description} | Fix: ${i.patch}` },
        locations: [
          {
            physicalLocation: {
              artifactLocation: { uri: review.file },
              region: {
                startLine: i.line,
                endLine: i.endLine ?? i.line
              }
            }
          }
        ]
      }))
    };
  });

  return {
    version: '2.1.0',
    $schema: 'https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json',
    runs: sarifRuns
  };
}
